import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ArrowLeft,
  ArrowRight,
  Delete,
  Droplets,
  FileText,
  Flame,
  Hammer,
  Heart,
  KeyRound,
  Lock,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Language } from '../types';
import {
  playDoorCreak,
  playEscapeVictory,
  playHeartbeat,
  playHorrorFootstep,
  playItemPickup,
  playJumpscareScream,
  playLockedRattle,
  playSafeBeep,
  playShadowDashWhoosh,
  startHorrorAmbience,
  stopHorrorAmbience,
} from '../utils/horrorAudio';

interface HorrorGameViewProps {
  lang: Language;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onExit: () => void;
}

type HorrorItemId = 'brass_key' | 'crowbar' | 'code_note' | 'oil_flask' | 'red_master_key';

interface InventorySlot {
  id: HorrorItemId;
  uid: number;
}

interface WallBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  enabled: boolean;
}

interface DoorEntity {
  id: string;
  pivot: THREE.Group;
  wallBox: WallBox;
  closedYaw: number;
  openYaw: number;
  isOpen: boolean;
  currentYaw: number;
  lockedBy: 'none' | 'brass_key' | 'red_master_key' | 'crowbar';
  labelAr: string;
  labelEn: string;
  interactPos: THREE.Vector3;
  isExit?: boolean;
}

interface WorldItem {
  uid: number;
  id: HorrorItemId;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  picked: boolean;
  bobPhase: number;
}

const ITEM_META: Record<
  HorrorItemId,
  { nameAr: string; nameEn: string; color: string; bg: string }
> = {
  brass_key: {
    nameAr: 'مفتاح نحاسي',
    nameEn: 'Brass Key',
    color: 'text-amber-300',
    bg: 'border-amber-500/60 bg-amber-950/60',
  },
  crowbar: {
    nameAr: 'عتلة حديدية',
    nameEn: 'Crowbar',
    color: 'text-sky-300',
    bg: 'border-sky-500/60 bg-sky-950/60',
  },
  code_note: {
    nameAr: 'ورقة الكود',
    nameEn: 'Code Note',
    color: 'text-yellow-200',
    bg: 'border-yellow-400/60 bg-yellow-950/60',
  },
  oil_flask: {
    nameAr: 'زيت الفانوس',
    nameEn: 'Lantern Oil',
    color: 'text-emerald-300',
    bg: 'border-emerald-500/60 bg-emerald-950/60',
  },
  red_master_key: {
    nameAr: 'المفتاح الأحمر الكبير',
    nameEn: 'RED MASTER KEY',
    color: 'text-rose-300',
    bg: 'border-rose-500 bg-rose-950/80',
  },
};

const PLAYER_RADIUS = 0.36;
const WALK_SPEED = 4.2;
const SPRINT_SPEED = 6.35;
const CROUCH_SPEED = 2.55;
const FLOOR_Y = [0, 3.6, 7.2];
const EYE_STAND = 1.62;
const EYE_CROUCH = 1.02;
const INV_LIMIT = 4;

// Helper to create procedural dark horror textures (wood, plaster, stone, rug)
function makeProceduralTexture(
  kind: 'wood' | 'wall' | 'roof' | 'brick' | 'carpet',
  repeatX = 2,
  repeatY = 2
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (kind === 'wood') {
    ctx.fillStyle = '#332216';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#3b281a' : '#2b1c12';
      ctx.fillRect(0, i * 32, 256, 30);
      ctx.fillStyle = '#1b110a';
      ctx.fillRect(0, i * 32 + 30, 256, 2);
      for (let g = 0; g < 18; g++) {
        ctx.fillStyle = `rgba(0,0,0,${0.08 + Math.random() * 0.1})`;
        ctx.fillRect(0, i * 32 + Math.random() * 28, 256, 1.5);
      }
    }
  } else if (kind === 'wall') {
    ctx.fillStyle = '#3a342e';
    ctx.fillRect(0, 0, 256, 256);
    // Old striped faded wallpaper
    for (let x = 0; x < 256; x += 24) {
      ctx.fillStyle = x % 48 === 0 ? 'rgba(0,0,0,0.14)' : 'rgba(255,240,215,0.04)';
      ctx.fillRect(x, 0, 12, 256);
    }
    // Grime blotches
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(18,14,10,${0.05 + Math.random() * 0.12})`;
      ctx.beginPath();
      ctx.arc(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 22, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'roof') {
    ctx.fillStyle = '#2d3138';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 120; i++) {
      const shade = 34 + Math.floor(Math.random() * 26);
      ctx.fillStyle = `rgb(${shade},${shade + 3},${shade + 8})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 14, 8 + Math.random() * 14);
    }
  } else if (kind === 'brick') {
    ctx.fillStyle = '#2c2220';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) {
      const y = row * 32;
      const offset = row % 2 === 0 ? 0 : 32;
      for (let col = -1; col < 5; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#422c26' : '#382520';
        ctx.fillRect(col * 64 + offset + 2, y + 2, 60, 28);
      }
    }
  } else {
    ctx.fillStyle = '#4a171c';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#73532a';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, 220, 220);
    ctx.strokeRect(42, 42, 172, 172);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

// Compute the continuous walkable floor height (handles the two smooth staircases!)
function sampleFloorY(x: number, z: number, currentY: number): number {
  // Staircase 1: Floor 0 (y=0) -> Floor 1 (y=3.6), x in [-8.6, -5.6], z in [-8.2, -1.8]
  if (x >= -8.8 && x <= -5.4 && z >= -8.4 && z <= -1.6) {
    const t = Math.max(0, Math.min(1, (-1.8 - z) / 6.4));
    const stairY = t * 3.6;
    if (Math.abs(stairY - currentY) < 1.35) return stairY;
  }

  // Staircase 2: Floor 1 (y=3.6) -> Rooftop (y=7.2), x in [5.6, 8.6], z in [-8.2, -1.8]
  if (x >= 5.4 && x <= 8.8 && z >= -8.4 && z <= -1.6) {
    const t = Math.max(0, Math.min(1, (-1.8 - z) / 6.4));
    const stairY = 3.6 + t * 3.6;
    if (Math.abs(stairY - currentY) < 1.35) return stairY;
  }

  // Snap cleanly to current floor level
  if (currentY >= 5.5) return FLOOR_Y[2];
  if (currentY >= 1.9) return FLOOR_Y[1];
  return FLOOR_Y[0];
}

function generateSafeCode(): string {
  return String(1000 + Math.floor(Math.random() * 9000));
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function HorrorGameView({
  lang,
  soundEnabled,
  onToggleSound,
  onExit,
}: HorrorGameViewProps) {
  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'GAMEOVER' | 'ESCAPED'>('MENU');
  const [pointerLocked, setPointerLocked] = useState(false);
  const [chances, setChances] = useState(1);
  const [oil, setOil] = useState(100);
  const [inventory, setInventory] = useState<InventorySlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [safeCode, setSafeCode] = useState<string>(() => generateSafeCode());
  const [safeOpen, setSafeOpen] = useState(false);
  const [safeModalOpen, setSafeModalOpen] = useState(false);
  const [safeInput, setSafeInput] = useState('');
  const [safeError, setSafeError] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [promptText, setPromptText] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [jumpscareActive, setJumpscareActive] = useState(false);
  const [scaresSurvived, setScaresSurvived] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [floorLabel, setFloorLabel] = useState<0 | 1 | 2>(0);
  const [crouching, setCrouching] = useState(false);

  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const langRef = useRef(lang);
  langRef.current = lang;
  const stateRef = useRef(gameState);
  stateRef.current = gameState;
  const inventoryRef = useRef<InventorySlot[]>(inventory);
  inventoryRef.current = inventory;
  const selectedSlotRef = useRef(selectedSlot);
  selectedSlotRef.current = selectedSlot;
  const safeCodeRef = useRef(safeCode);
  safeCodeRef.current = safeCode;
  const safeOpenRef = useRef(safeOpen);
  safeOpenRef.current = safeOpen;
  const modalOpenRef = useRef(false);
  modalOpenRef.current = safeModalOpen || noteOpen;

  const toastTimerRef = useRef<number>(0);
  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const actionsRef = useRef<{
    startGame: () => void;
    unlockSafe: () => void;
    dropSelected: () => void;
    useOilIfSelected: () => void;
    triggerFlare: () => void;
  }>({
    startGame: () => {},
    unlockSafe: () => {},
    dropSelected: () => {},
    useOilIfSelected: () => {},
    triggerFlare: () => {},
  });

  // Sync ambience with gameState & soundEnabled
  useEffect(() => {
    if (gameState === 'PLAYING' && soundEnabled) {
      startHorrorAmbience(true);
    } else {
      stopHorrorAmbience();
    }
    return () => {
      stopHorrorAmbience();
    };
  }, [gameState, soundEnabled]);

  // Main Three.js Horror House Scene
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth || window.innerWidth, mount.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030306);
    scene.fog = new THREE.FogExp2(0x030306, 0.145);

    const camera = new THREE.PerspectiveCamera(
      70,
      (mount.clientWidth || window.innerWidth) / Math.max(1, mount.clientHeight || window.innerHeight),
      0.08,
      70
    );
    scene.add(camera);

    // Very subtle dark moonlight ambient so silhouettes stay haunting, not pitch-blank dead pixels
    const ambient = new THREE.AmbientLight(0x283044, 0.34);
    scene.add(ambient);

    const moonLight = new THREE.DirectionalLight(0x8aa8e6, 0.38);
    moonLight.position.set(16, 28, -14);
    scene.add(moonLight);

    // Moon orb visible from the rooftop!
    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false })
    );
    moonMesh.position.set(22, 26, -26);
    scene.add(moonMesh);

    // Twinkling stars above the rooftop
    const starPositions = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 90;
      starPositions[i * 3 + 1] = 16 + Math.random() * 26;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.22, fog: false })
    );
    scene.add(stars);

    // First-person Hand-Held Brass Lantern attached to camera!
    const lanternGroup = new THREE.Group();
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x7c5b29, roughness: 0.38, metalness: 0.8 });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e1812, roughness: 0.65, metalness: 0.7 });
    const glassMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9 });

    const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.055, 10), metalMat);
    const glassCore = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 0.19, 10), glassMat);
    glassCore.position.y = 0.12;
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.06, 10), metalMat);
    topCap.position.y = 0.24;
    const finial = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 14), darkMetalMat);
    finial.position.y = 0.3;

    // Tiny vertical brass cage ribs
    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.21, 6), darkMetalMat);
      rib.position.set(Math.cos(a) * 0.095, 0.12, Math.sin(a) * 0.095);
      lanternGroup.add(rib);
    }

    // Inner flickering flame cone
    const flameCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.032, 0.09, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
    );
    flameCone.position.y = 0.11;

    // Right hand forearm sleeve hint holding the lantern
    const armMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.065, 0.32, 8),
      new THREE.MeshStandardMaterial({ color: 0x26211d, roughness: 0.9 })
    );
    armMesh.rotation.z = 0.95;
    armMesh.rotation.x = 0.4;
    armMesh.position.set(0.14, 0.22, 0.16);

    lanternGroup.add(baseCap, glassCore, topCap, finial, flameCone, armMesh);
    lanternGroup.position.set(0.32, -0.34, -0.48);
    camera.add(lanternGroup);

    // Warm local lantern light (only illuminates short radius around the player!)
    const lanternPoint = new THREE.PointLight(0xffb454, 5.4, 11.5, 1.75);
    lanternPoint.position.set(0.28, -0.1, -0.58);
    camera.add(lanternPoint);

    // Forward beam spot so holding the lantern illuminates slightly further ahead
    const lanternSpot = new THREE.SpotLight(0xffc978, 6.2, 16, Math.PI / 3.4, 0.65, 1.45);
    lanternSpot.position.set(0.22, -0.08, -0.3);
    lanternSpot.target.position.set(0.0, -0.25, -5.5);
    camera.add(lanternSpot);
    camera.add(lanternSpot.target);

    // Textures & Materials
    const texWood = makeProceduralTexture('wood', 5, 5);
    const texWall = makeProceduralTexture('wall', 3, 1.5);
    const texRoof = makeProceduralTexture('roof', 6, 6);
    const texBrick = makeProceduralTexture('brick', 2, 1.5);
    const texCarpet = makeProceduralTexture('carpet', 1, 1);

    const floorMat = new THREE.MeshStandardMaterial({ map: texWood, roughness: 0.85, metalness: 0.05 });
    const wallMat = new THREE.MeshStandardMaterial({ map: texWall, roughness: 0.92, metalness: 0.02 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x221b17, roughness: 0.95 });
    const roofMat = new THREE.MeshStandardMaterial({ map: texRoof, roughness: 0.95 });
    const parapetMat = new THREE.MeshStandardMaterial({ map: texBrick, roughness: 0.9 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.78 });
    const doorWoodMat = new THREE.MeshStandardMaterial({ color: 0x4d2c19, roughness: 0.7 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.45, metalness: 0.85 });

    const wallBoxes: WallBox[] = [];
    const doors: DoorEntity[] = [];

    const addWall = (
      x: number,
      yBottom: number,
      z: number,
      w: number,
      h: number,
      d: number,
      mat: THREE.Material = wallMat,
      collide = true
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, yBottom + h / 2, z);
      scene.add(mesh);
      const box: WallBox = {
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: yBottom,
        maxY: yBottom + h,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        enabled: collide,
      };
      if (collide) wallBoxes.push(box);
      return { mesh, box };
    };

    const addFloorSlab = (
      x1: number,
      x2: number,
      z1: number,
      z2: number,
      yTop: number,
      mat: THREE.Material = floorMat,
      thickness = 0.22
    ) => {
      const w = x2 - x1;
      const d = z2 - z1;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, thickness, d), mat);
      mesh.position.set((x1 + x2) / 2, yTop - thickness / 2, (z1 + z2) / 2);
      scene.add(mesh);
      return mesh;
    };

    const addDoor = (
      id: string,
      hingeX: number,
      yBottom: number,
      hingeZ: number,
      width: number,
      height: number,
      axis: 'x' | 'z',
      lockedBy: DoorEntity['lockedBy'],
      labelAr: string,
      labelEn: string,
      tintHex = 0x52301c,
      isExit = false
    ) => {
      const pivot = new THREE.Group();
      pivot.position.set(hingeX, yBottom, hingeZ);

      const dMat = new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.65, metalness: isExit ? 0.15 : 0.05 });
      const panelGeo =
        axis === 'x'
          ? new THREE.BoxGeometry(width, height, 0.16)
          : new THREE.BoxGeometry(0.16, height, width);
      const panel = new THREE.Mesh(panelGeo, dMat);
      panel.position.set(axis === 'x' ? width / 2 : 0, height / 2, axis === 'z' ? width / 2 : 0);
      pivot.add(panel);

      // Door handle
      const handleColor = lockedBy === 'red_master_key' ? 0xf43f5e : lockedBy === 'brass_key' ? 0xfacc15 : 0xd4a373;
      const handle = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 10, 10),
        new THREE.MeshStandardMaterial({ color: handleColor, roughness: 0.25, metalness: 0.85, emissive: isExit ? 0x7f1d1d : 0x000000, emissiveIntensity: 0.5 })
      );
      if (axis === 'x') handle.position.set(width - 0.26, 1.05, 0.12);
      else handle.position.set(0.12, 1.05, width - 0.26);
      pivot.add(handle);

      // If exit door, add dramatic red keyhole plate & subtle EXIT glow strip above
      if (isExit) {
        const frameTop = new THREE.Mesh(
          new THREE.BoxGeometry(width + 0.35, 0.22, 0.25),
          new THREE.MeshBasicMaterial({ color: 0x991b1b })
        );
        frameTop.position.set(hingeX + width / 2, yBottom + height + 0.12, hingeZ);
        scene.add(frameTop);
      }

      // If crowbar planked door, slap diagonal wooden boards across it!
      if (lockedBy === 'crowbar') {
        for (let b = 0; b < 2; b++) {
          const plank = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.1, 0.18, 0.08),
            new THREE.MeshStandardMaterial({ color: 0x8a643d, roughness: 0.9 })
          );
          plank.position.set(width / 2, 0.8 + b * 0.72, 0.12);
          plank.rotation.z = b === 0 ? 0.18 : -0.15;
          pivot.add(plank);
        }
      }

      scene.add(pivot);

      const centerX = axis === 'x' ? hingeX + width / 2 : hingeX;
      const centerZ = axis === 'z' ? hingeZ + width / 2 : hingeZ;
      const wallBox: WallBox = {
        minX: centerX - (axis === 'x' ? width / 2 : 0.2),
        maxX: centerX + (axis === 'x' ? width / 2 : 0.2),
        minY: yBottom,
        maxY: yBottom + height,
        minZ: centerZ - (axis === 'z' ? width / 2 : 0.2),
        maxZ: centerZ + (axis === 'z' ? width / 2 : 0.2),
        enabled: true,
      };
      wallBoxes.push(wallBox);

      const door: DoorEntity = {
        id,
        pivot,
        wallBox,
        closedYaw: 0,
        openYaw: Math.PI * 0.56,
        isOpen: false,
        currentYaw: 0,
        lockedBy,
        labelAr,
        labelEn,
        interactPos: new THREE.Vector3(centerX, yBottom + 1.2, centerZ),
        isExit,
      };
      doors.push(door);
      return door;
    };

    // ==================== BUILD FLOOR 0 (GROUND) ====================
    addFloorSlab(-10, 10, -10, 10, 0, floorMat);
    // Exterior walls of Floor 0 (height 3.6)
    addWall(-10, 0, 0, 0.4, 3.6, 20.4, wallMat); // West
    addWall(10, 0, 0, 0.4, 3.6, 20.4, wallMat); // East
    addWall(0, 0, -10, 20.4, 3.6, 0.4, wallMat); // North
    // South wall with Front Exit Doorway (x: -1.1..1.1)
    addWall(-5.55, 0, 10, 8.9, 3.6, 0.4, wallMat);
    addWall(5.55, 0, 10, 8.9, 3.6, 0.4, wallMat);
    addWall(0, 2.55, 10, 2.4, 1.05, 0.4, wallMat);
    addDoor(
      'front_exit',
      -1.1,
      0,
      9.92,
      2.2,
      2.55,
      'x',
      'red_master_key',
      'باب الخروج الرئيسي (يحتاج المفتاح الأحمر الكبير)',
      'Front Exit Door (Needs RED MASTER KEY)',
      0x4a1919,
      true
    );

    // Interior walls Floor 0
    // West wall dividing Living Hall (x=-10..-4) from Foyer with wide doorway z=3..5.2
    addWall(-4, 0, 0.5, 0.3, 3.6, 5.0, wallMat); // z: -2..3
    addWall(-4, 0, 7.6, 0.3, 3.6, 4.8, wallMat); // z: 5.2..10
    addDoor('living_door', -4, 0, 3.0, 2.2, 2.5, 'z', 'none', 'باب غرفة المعيشة', 'Living Room Door');

    // East wall dividing Study Library (x=4..10) from Foyer with doorway z=3..5.2
    addWall(4, 0, 0.5, 0.3, 3.6, 5.0, wallMat);
    addWall(4, 0, 7.6, 0.3, 3.6, 4.8, wallMat);
    addDoor('study_door', 4, 0, 3.0, 2.2, 2.5, 'z', 'none', 'باب المكتبة (الخزنة بالداخل)', 'Study Library Door');

    // North divider wall at z=-2 separating Foyer/Living/Study from Back Hall & Stairs
    addWall(-7, 0, -2, 6.0, 3.6, 0.3, wallMat); // behind Living (keep clear of stair entrance x=-8.6..-5.6! Wait: add doorway!)
    // Actually carve opening for Stairwell 1 (x=-8.6..-5.6) at z=-2!
    wallBoxes.pop();
    scene.children.pop();
    addWall(-9.3, 0, -2, 1.4, 3.6, 0.3, wallMat);
    addWall(-4.8, 0, -2, 1.6, 3.6, 0.3, wallMat);
    // Center arch between Foyer & Back Hall (open doorway x=-1.4..1.4)
    addWall(-2.7, 0, -2, 2.6, 3.6, 0.3, wallMat);
    addWall(2.7, 0, -2, 2.6, 3.6, 0.3, wallMat);
    addWall(7.0, 0, -2, 6.0, 3.6, 0.3, wallMat);

    // Living Room furniture (table, rug, old sofa)
    const rug = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.04, 4.8), new THREE.MeshStandardMaterial({ map: texCarpet, roughness: 0.96 }));
    rug.position.set(-7, 0.02, 4.8);
    scene.add(rug);
    addWall(-7, 0, 4.8, 2.0, 0.85, 1.1, darkWoodMat); // Dining table
    addWall(-9.1, 0, 7.6, 1.2, 0.95, 3.2, new THREE.MeshStandardMaterial({ color: 0x3b2024, roughness: 0.95 })); // Old sofa

    // Study Library furniture (bookshelves + desk)
    addWall(9.2, 0, -0.2, 0.8, 2.6, 3.2, darkWoodMat); // Bookshelf
    addWall(7.2, 0, 8.8, 2.6, 0.9, 1.0, darkWoodMat); // Desk
    // Foyer grand red welcome mat near exit
    const foyerMat = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 2.0), new THREE.MeshStandardMaterial({ color: 0x5c191f, roughness: 0.95 }));
    foyerMat.position.set(0, 0.02, 8.2);
    scene.add(foyerMat);

    // Kitchen counter in Back Hall (North side)
    addWall(0.5, 0, -8.8, 5.2, 0.98, 1.1, darkWoodMat);

    // ==================== THE COMBINATION SAFE (in Study Library) ====================
    const safeGroup = new THREE.Group();
    safeGroup.position.set(9.1, 0, 4.0);
    const safeBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.28, 1.2), ironMat);
    safeBody.position.y = 0.64;
    const safeDoorPivot = new THREE.Group();
    safeDoorPivot.position.set(-0.56, 0.64, 0.56);
    const safeDoorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.12, 1.06),
      new THREE.MeshStandardMaterial({ color: 0x3a4149, roughness: 0.35, metalness: 0.85 })
    );
    safeDoorMesh.position.set(0, 0, -0.53);
    const safeDial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.9 })
    );
    safeDial.rotation.z = Math.PI / 2;
    safeDial.position.set(-0.08, 0.05, -0.53);
    safeDoorPivot.add(safeDoorMesh, safeDial);
    safeGroup.add(safeBody, safeDoorPivot);
    scene.add(safeGroup);
    wallBoxes.push({ minX: 8.5, maxX: 9.75, minY: 0, maxY: 1.4, minZ: 3.35, maxZ: 4.65, enabled: true });
    const safeInteractPos = new THREE.Vector3(8.5, 1.0, 4.0);

    // ==================== STAIRCASE 1 (Floor 0 -> Floor 1) ====================
    for (let s = 0; s < 14; s++) {
      const t = s / 13;
      const sz = -2.0 - t * 6.0;
      const sy = t * 3.45;
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.25, 0.52), darkWoodMat);
      step.position.set(-7.1, sy, sz);
      scene.add(step);
    }

    // ==================== BUILD FLOOR 1 (UPPER FLOOR, y=3.6) ====================
    // Floor slab with cutouts for Stairwell 1 (x:-8.6..-5.6, z:-8.2..-1.8) AND keep solid under rest
    addFloorSlab(-10, -8.6, -10, 10, 3.6, floorMat);
    addFloorSlab(-5.6, 10, -10, 10, 3.6, floorMat);
    addFloorSlab(-8.6, -5.6, -1.8, 10, 3.6, floorMat);
    addFloorSlab(-8.6, -5.6, -10, -8.2, 3.6, floorMat);

    // Floor 1 Exterior walls
    addWall(-10, 3.6, 0, 0.4, 3.6, 20.4, wallMat);
    addWall(10, 3.6, 0, 0.4, 3.6, 20.4, wallMat);
    addWall(0, 3.6, -10, 20.4, 3.6, 0.4, wallMat);
    addWall(0, 3.6, 10, 20.4, 3.6, 0.4, wallMat);

    // Master Bedroom wall (z = -2) with LOCKED BRASS KEY DOOR!
    addWall(-5.5, 3.6, -2, 9.0, 3.6, 0.3, wallMat); // x:-10..-1.0
    addWall(5.6, 3.6, -2, 8.8, 3.6, 0.3, wallMat); // x: 1.2..10
    addDoor(
      'bedroom_door',
      -1.0,
      3.6,
      -2.0,
      2.2,
      2.5,
      'x',
      'brass_key',
      'غرفة النوم المقفلة (تحتاج المفتاح النحاسي)',
      'Locked Bedroom (Needs Brass Key)',
      0x5c3c18
    );

    // Master Bedroom furniture
    addWall(-6.5, 3.6, 5.2, 3.2, 0.9, 4.2, new THREE.MeshStandardMaterial({ color: 0x451a1f, roughness: 0.95 })); // Bed
    addWall(8.2, 3.6, 7.6, 1.4, 2.4, 2.6, darkWoodMat); // Wardrobe
    addWall(0.5, 3.6, 7.2, 2.2, 0.82, 1.0, darkWoodMat); // Dresser

    // ==================== STAIRCASE 2 (Floor 1 -> Rooftop y=7.2) ====================
    for (let s = 0; s < 14; s++) {
      const t = s / 13;
      const sz = -2.0 - t * 6.0;
      const sy = 3.6 + t * 3.45;
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.25, 0.52), darkWoodMat);
      step.position.set(7.1, sy, sz);
      scene.add(step);
    }

    // ==================== BUILD FLOOR 2 (OPEN MOONLIT ROOFTOP, y=7.2) ====================
    // Cutout for Staircase 2 (x: 5.6..8.6, z: -8.2..-1.8)
    addFloorSlab(-10, 5.6, -10, 10, 7.2, roofMat, 0.3);
    addFloorSlab(8.6, 10, -10, 10, 7.2, roofMat, 0.3);
    addFloorSlab(5.6, 8.6, -1.8, 10, 7.2, roofMat, 0.3);
    addFloorSlab(5.6, 8.6, -10, -8.2, 7.2, roofMat, 0.3);

    // Rooftop low parapet walls so player never falls off
    addWall(-9.8, 7.2, 0, 0.4, 1.35, 20.0, parapetMat);
    addWall(9.8, 7.2, 0, 0.4, 1.35, 20.0, parapetMat);
    addWall(0, 7.2, -9.8, 20.0, 1.35, 0.4, parapetMat);
    addWall(0, 7.2, 9.8, 20.0, 1.35, 0.4, parapetMat);

    // Creepy Rooftop Shed (holds the Safe Code Note behind a Crowbar-planked door!)
    addWall(-7.6, 7.2, 4.6, 0.35, 2.9, 5.2, parapetMat); // West shed wall
    addWall(-2.4, 7.2, 4.6, 0.35, 2.9, 5.2, parapetMat); // East shed wall
    addWall(-5.0, 7.2, 7.1, 5.5, 2.9, 0.35, parapetMat); // South shed wall
    addWall(-5.0, 10.1, 4.6, 5.8, 0.3, 5.6, ceilMat); // Shed roof
    addWall(-6.8, 7.2, 2.1, 1.8, 2.9, 0.35, parapetMat);
    addWall(-3.2, 7.2, 2.1, 1.8, 2.9, 0.35, parapetMat);
    addDoor(
      'roof_shed',
      -5.9,
      7.2,
      2.1,
      1.8,
      2.4,
      'x',
      'crowbar',
      'مخزن السطح المغلق بألواح (يحتاج العتلة)',
      'Planked Roof Shed (Needs Crowbar)',
      0x473526
    );

    // Decorative Water Tower & Chimney on rooftop
    const towerTank = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 2.4, 12),
      new THREE.MeshStandardMaterial({ color: 0x3b2f28, roughness: 0.9 })
    );
    towerTank.position.set(6.5, 9.4, 6.2);
    scene.add(towerTank);
    addWall(6.5, 7.2, 6.2, 1.8, 1.2, 1.8, ironMat);

    // ==================== 3D PICKUP ITEMS BUILDER ====================
    const makeItemMesh = (id: HorrorItemId): THREE.Group => {
      const g = new THREE.Group();
      if (id === 'brass_key') {
        const m = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.9, emissive: 0x854d0e, emissiveIntensity: 0.65 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 16), m);
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.04), m);
        shaft.position.x = 0.22;
        const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.04), m);
        teeth.position.set(0.32, -0.06, 0);
        g.add(ring, shaft, teeth);
      } else if (id === 'red_master_key') {
        const m = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.2, metalness: 0.75, emissive: 0xdc2626, emissiveIntensity: 1.2 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 10, 18), m);
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.075, 0.055), m);
        shaft.position.x = 0.34;
        const teeth1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 0.055), m);
        teeth1.position.set(0.42, -0.09, 0);
        const teeth2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.055), m);
        teeth2.position.set(0.52, -0.07, 0);
        const glow = new THREE.PointLight(0xff2e2e, 2.5, 4.5);
        g.add(ring, shaft, teeth1, teeth2, glow);
      } else if (id === 'crowbar') {
        const m = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.85, emissive: 0x0c4a6e, emissiveIntensity: 0.45 });
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.78, 8), m);
        bar.rotation.z = Math.PI / 2;
        const hook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.028, 6, 12, Math.PI), m);
        hook.position.set(-0.38, 0.07, 0);
        g.add(bar, hook);
      } else if (id === 'code_note') {
        const paper = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.02, 0.46),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85, emissive: 0x713f12, emissiveIntensity: 0.35 })
        );
        const glow = new THREE.PointLight(0xfde047, 1.4, 3.2);
        glow.position.y = 0.2;
        g.add(paper, glow);
      } else {
        // Lantern oil flask
        const flask = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.12, 0.3, 10),
          new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.25, metalness: 0.3, emissive: 0x065f46, emissiveIntensity: 0.7 })
        );
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.1, 8), metalMat);
        neck.position.y = 0.2;
        g.add(flask, neck);
      }
      scene.add(g);
      return g;
    };

    const worldItems: WorldItem[] = [];
    let itemUidCounter = 1;

    const spawnItem = (id: HorrorItemId, x: number, y: number, z: number) => {
      const mesh = makeItemMesh(id);
      mesh.position.set(x, y, z);
      worldItems.push({
        uid: itemUidCounter++,
        id,
        mesh,
        pos: new THREE.Vector3(x, y, z),
        picked: false,
        bobPhase: Math.random() * Math.PI * 2,
      });
    };

    // ==================== THE SHADOW ENTITY (Granny + Slendrina silhouette!) ====================
    const entityGroup = new THREE.Group();
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x020204 });
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.56, 2.35, 10), shadowMat);
    cloak.position.y = 1.18;
    const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.48, 0.32), shadowMat);
    shoulders.position.y = 1.98;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), shadowMat);
    head.scale.set(0.92, 1.18, 0.92);
    head.position.y = 2.42;
    // Only two haunting tiny pinpoint eyes glowing dimly in the dark!
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd0d0 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
    eyeL.position.set(-0.085, 2.45, 0.24);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
    eyeR.position.set(0.085, 2.45, 0.24);
    entityGroup.add(cloak, shoulders, head, eyeL, eyeR);
    entityGroup.position.set(0, 0, -7);
    scene.add(entityGroup);

    // Separate ghost figure for brief Shadow Dash Jumpscares running quickly across your path!
    const dashShadow = entityGroup.clone();
    dashShadow.visible = false;
    scene.add(dashShadow);

    // Hide stalking entity initially until Red Master Key awakens the final chase
    entityGroup.visible = false;

    // Simulation state
    const playerPos = new THREE.Vector3(0, 0, 6.2);
    let yaw = 0;
    let pitch = 0;
    let curEye = EYE_STAND;
    let isCrouching = false;
    let chancesLeft = 1;
    let oilLeft = 100;
    let flareTimer = 0;
    let footstepAcc = 0;
    let headBob = 0;
    let heartbeatAcc = 0;
    let elapsed = 0;
    let scaresCount = 0;
    let graceTimer = 3.0;
    let jumpscareTimer = 0;
    let entitySpeed = 3.35;
    let finalChaseActive = false;
    let dashTimer = 0;
    let nextDashAt = 120;
    let dashStart = new THREE.Vector3();
    let dashEnd = new THREE.Vector3();
    let safeOpened = false;
    let redKeySpawned = false;
    let lastPrompt = '';
    let lastOilInt = 100;
    let lastFloor: 0 | 1 | 2 = 0;
    let lastSecInt = 0;
    let dragging = false;

    const keys: Record<string, boolean> = {};

    const resetWorld = () => {
      // Clear previous pickups
      while (worldItems.length > 0) {
        const it = worldItems.pop()!;
        scene.remove(it.mesh);
      }

      // Close & re-lock doors
      for (const d of doors) {
        d.isOpen = false;
        d.currentYaw = 0;
        d.pivot.rotation.y = 0;
        d.wallBox.enabled = true;
        if (d.id === 'front_exit') d.lockedBy = 'red_master_key';
        if (d.id === 'bedroom_door') d.lockedBy = 'brass_key';
        if (d.id === 'roof_shed') d.lockedBy = 'crowbar';
      }

      safeOpened = false;
      redKeySpawned = false;
      safeDoorPivot.rotation.y = 0;
      const newCode = generateSafeCode();
      setSafeCode(newCode);
      safeCodeRef.current = newCode;
      setSafeOpen(false);
      safeOpenRef.current = false;
      setSafeModalOpen(false);
      setSafeInput('');
      setSafeError(false);
      setNoteOpen(false);

      // Randomize key locations slightly for replayability!
      const brassSpot = Math.random() < 0.5 ? [-7.0, 1.05, 4.8] : [0.5, 1.15, -8.8];
      spawnItem('brass_key', brassSpot[0], brassSpot[1], brassSpot[2]);

      const crowbarSpot = Math.random() < 0.5 ? [-6.5, 4.68, 5.2] : [0.5, 4.65, 7.2];
      spawnItem('crowbar', crowbarSpot[0], crowbarSpot[1], crowbarSpot[2]);

      // Safe Code Note hidden inside the Rooftop Shed!
      spawnItem('code_note', -5.0, 8.2, 5.3);

      // Two helpful Lantern Oil refills (one ground, one upper floor)
      spawnItem('oil_flask', -9.0, 1.12, 7.6);
      spawnItem('oil_flask', -2.5, 4.5, -8.2);

      // Reset player
      playerPos.set(0, 0, 6.4);
      yaw = 0;
      pitch = 0;
      isCrouching = false;
      setCrouching(false);
      chancesLeft = 1;
      setChances(1);
      oilLeft = 100;
      setOil(100);
      elapsed = 0;
      setElapsedSec(0);
      scaresCount = 0;
      setScaresSurvived(0);
      graceTimer = 4.5;
      jumpscareTimer = 0;
      setJumpscareActive(false);
      finalChaseActive = false;
      entityGroup.visible = false;
      entityGroup.position.set(0, 0, -7.2);
      dashShadow.visible = false;
      dashTimer = 0;
      nextDashAt = 120;
      setInventory([]);
      inventoryRef.current = [];
      setSelectedSlot(0);
    };

    const addToInventory = (id: HorrorItemId): boolean => {
      const curr = inventoryRef.current;
      if (curr.length >= INV_LIMIT) {
        showToast(langRef.current === 'ar' ? 'الحقيبة ممتلئة (4 أغراض)! اضغط Q لإسقاط غرض.' : 'Inventory full (4 slots)! Press Q to drop.');
        return false;
      }
      const next = [...curr, { id, uid: Date.now() + Math.random() }];
      inventoryRef.current = next;
      setInventory(next);
      setSelectedSlot(next.length - 1);
      if (soundRef.current) playItemPickup();
      const meta = ITEM_META[id];
      if (id === 'red_master_key' && !finalChaseActive) {
        finalChaseActive = true;
        graceTimer = 2.2;
        entityGroup.visible = true;
        // Spawn behind/far inside the mansion so player can sprint for the exit!
        entityGroup.position.set(0, playerPos.y, Math.max(-9.5, playerPos.z - 12.5));
        if (soundRef.current) playJumpscareScream();
        jumpscareTimer = 0.65;
        setJumpscareActive(true);
        showToast(
          langRef.current === 'ar'
            ? 'الظل استيقظ! اهرب للباب الرئيسي فوراً!'
            : 'The Shadow awakened! Escape to the Front Door NOW!'
        );
      } else {
        showToast(langRef.current === 'ar' ? `التقطت: ${meta.nameAr}` : `Picked up: ${meta.nameEn}`);
      }
      return true;
    };

    const consumeItem = (id: HorrorItemId): boolean => {
      const idx = inventoryRef.current.findIndex((s) => s.id === id);
      if (idx === -1) return false;
      const next = inventoryRef.current.filter((_, i) => i !== idx);
      inventoryRef.current = next;
      setInventory(next);
      setSelectedSlot((prev) => Math.max(0, Math.min(prev, Math.max(0, next.length - 1))));
      return true;
    };

    const hasItem = (id: HorrorItemId) => inventoryRef.current.some((s) => s.id === id);

    const dropSelected = () => {
      const idx = selectedSlotRef.current;
      const slot = inventoryRef.current[idx];
      if (!slot) return;
      const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      const dropX = Math.max(-9, Math.min(9, playerPos.x + forward.x * 1.1));
      const dropZ = Math.max(-9, Math.min(9, playerPos.z + forward.z * 1.1));
      spawnItem(slot.id, dropX, playerPos.y + 0.55, dropZ);
      const next = inventoryRef.current.filter((_, i) => i !== idx);
      inventoryRef.current = next;
      setInventory(next);
      setSelectedSlot((prev) => Math.max(0, Math.min(prev, Math.max(0, next.length - 1))));
    };

    const useOilIfSelected = () => {
      const slot = inventoryRef.current[selectedSlotRef.current];
      if (slot?.id === 'oil_flask') {
        consumeItem('oil_flask');
        oilLeft = 100;
        setOil(100);
        if (soundRef.current) playItemPickup();
        showToast(langRef.current === 'ar' ? 'تم تعبئة الفانوس بالزيت!' : 'Lantern refilled to 100%!');
      } else if (slot?.id === 'code_note') {
        setNoteOpen(true);
        document.exitPointerLock?.();
      }
    };

    const triggerFlare = () => {
      if (oilLeft < 10) return;
      oilLeft = Math.max(4, oilLeft - 8);
      flareTimer = 1.6;
      setOil(Math.round(oilLeft));
    };

    const tryInteract = () => {
      if (stateRef.current !== 'PLAYING' || modalOpenRef.current) return;

      // 1. Check nearby pickup items
      let bestItem: WorldItem | null = null;
      let bestItemDist = 2.55;
      for (const it of worldItems) {
        if (it.picked) continue;
        const d = it.pos.distanceTo(new THREE.Vector3(playerPos.x, playerPos.y + 0.9, playerPos.z));
        if (d < bestItemDist) {
          bestItemDist = d;
          bestItem = it;
        }
      }
      if (bestItem) {
        if (bestItem.id === 'oil_flask' && inventoryRef.current.length >= INV_LIMIT) {
          // Allow drinking/using oil directly if inventory full!
          bestItem.picked = true;
          bestItem.mesh.visible = false;
          oilLeft = 100;
          setOil(100);
          if (soundRef.current) playItemPickup();
          showToast(langRef.current === 'ar' ? 'تم تعبئة الفانوس مباشرة!' : 'Lantern refilled directly!');
          return;
        }
        if (addToInventory(bestItem.id)) {
          bestItem.picked = true;
          bestItem.mesh.visible = false;
          if (bestItem.id === 'code_note') {
            setNoteOpen(true);
            document.exitPointerLock?.();
          }
        }
        return;
      }

      // 2. Check the Study Safe
      if (!safeOpened) {
        const dSafe = safeInteractPos.distanceTo(new THREE.Vector3(playerPos.x, playerPos.y + 1.0, playerPos.z));
        if (dSafe < 2.6) {
          setSafeInput('');
          setSafeError(false);
          setSafeModalOpen(true);
          document.exitPointerLock?.();
          return;
        }
      }

      // 3. Check nearby Doors
      let bestDoor: DoorEntity | null = null;
      let bestDoorDist = 2.85;
      for (const d of doors) {
        const dist = d.interactPos.distanceTo(new THREE.Vector3(playerPos.x, playerPos.y + 1.1, playerPos.z));
        if (dist < bestDoorDist) {
          bestDoorDist = dist;
          bestDoor = d;
        }
      }
      if (bestDoor) {
        if (bestDoor.lockedBy !== 'none') {
          if (hasItem(bestDoor.lockedBy)) {
            if (bestDoor.lockedBy === 'red_master_key' && bestDoor.isExit) {
              // ESCAPED!!
              consumeItem('red_master_key');
              if (soundRef.current) playEscapeVictory();
              setElapsedSec(Math.round(elapsed));
              setGameState('ESCAPED');
              stateRef.current = 'ESCAPED';
              document.exitPointerLock?.();
              return;
            }
            const usedKey = bestDoor.lockedBy;
            consumeItem(usedKey);
            bestDoor.lockedBy = 'none';
            bestDoor.isOpen = true;
            bestDoor.wallBox.enabled = false;
            if (soundRef.current) playDoorCreak();
            showToast(
              langRef.current === 'ar'
                ? usedKey === 'crowbar'
                  ? 'تم خلع الألواح بالعتلة!'
                  : 'تم فتح الباب بالمفتاح!'
                : usedKey === 'crowbar'
                  ? 'Planks pried open!'
                  : 'Door unlocked!'
            );
          } else {
            if (soundRef.current) playLockedRattle();
            showToast(langRef.current === 'ar' ? bestDoor.labelAr : bestDoor.labelEn);
          }
          return;
        }
        bestDoor.isOpen = !bestDoor.isOpen;
        bestDoor.wallBox.enabled = !bestDoor.isOpen;
        if (soundRef.current) playDoorCreak();
      }
    };

    const requestLock = () => {
      if (document.pointerLockElement !== renderer.domElement) {
        renderer.domElement.requestPointerLock?.();
      }
    };

    actionsRef.current = {
      startGame: () => {
        resetWorld();
        setGameState('PLAYING');
        stateRef.current = 'PLAYING';
        requestLock();
      },
      unlockSafe: () => {
        safeOpened = true;
        safeOpenRef.current = true;
        setSafeOpen(true);
        setSafeModalOpen(false);
        if (soundRef.current) playDoorCreak();
        if (!redKeySpawned) {
          redKeySpawned = true;
          spawnItem('red_master_key', 8.35, 0.86, 4.0);
        }
        showToast(
          langRef.current === 'ar'
            ? 'فُتحت الخزنة! خذ المفتاح الأحمر الكبير!'
            : 'Safe opened! Grab the RED MASTER KEY!'
        );
        requestLock();
      },
      dropSelected,
      useOilIfSelected,
      triggerFlare,
    };

    // Input handlers
    const onPointerLockChange = () => {
      setPointerLocked(document.pointerLockElement === renderer.domElement);
    };
    const onMouseMove = (e: MouseEvent) => {
      if (stateRef.current !== 'PLAYING' || modalOpenRef.current) return;
      const locked = document.pointerLockElement === renderer.domElement;
      if (!locked && !dragging) return;
      yaw -= e.movementX * 0.0022;
      pitch = Math.max(-1.18, Math.min(1.18, pitch - e.movementY * 0.0022));
    };
    const onMouseDown = (e: MouseEvent) => {
      if (stateRef.current !== 'PLAYING' || modalOpenRef.current) return;
      if (document.pointerLockElement !== renderer.domElement) {
        requestLock();
        dragging = true;
        return;
      }
      if (e.button === 0) tryInteract();
    };
    const onMouseUp = () => {
      dragging = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
      if (stateRef.current !== 'PLAYING') return;
      if (modalOpenRef.current) {
        if (e.code === 'Escape') {
          setSafeModalOpen(false);
          setNoteOpen(false);
        }
        return;
      }
      if (e.code === 'KeyE') tryInteract();
      else if (e.code === 'KeyC') {
        isCrouching = !isCrouching;
        setCrouching(isCrouching);
      } else if (e.code === 'KeyQ') {
        dropSelected();
      } else if (e.code === 'KeyF') {
        triggerFlare();
      } else if (e.code === 'KeyU' || e.code === 'Enter') {
        useOilIfSelected();
      } else if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        setSelectedSlot(idx);
        const s = inventoryRef.current[idx];
        if (s?.id === 'code_note') {
          setNoteOpen(true);
          document.exitPointerLock?.();
        } else if (s?.id === 'oil_flask') {
          consumeItem('oil_flask');
          oilLeft = 100;
          setOil(100);
          if (soundRef.current) playItemPickup();
          showToast(langRef.current === 'ar' ? 'تم تعبئة الفانوس!' : 'Lantern refilled!');
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    const onResize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = Math.max(1, mount.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    // Collision resolver against active WallBoxes on the player's current elevation
    const resolveCollisions = (nx: number, nz: number, y: number): [number, number] => {
      let rx = nx;
      let rz = nz;
      for (const b of wallBoxes) {
        if (!b.enabled) continue;
        if (y + 1.4 < b.minY || y + 0.35 > b.maxY) continue;
        const cx = Math.max(b.minX, Math.min(rx, b.maxX));
        const cz = Math.max(b.minZ, Math.min(rz, b.maxZ));
        const dx = rx - cx;
        const dz = rz - cz;
        const dSq = dx * dx + dz * dz;
        if (dSq < PLAYER_RADIUS * PLAYER_RADIUS) {
          const d = Math.sqrt(dSq);
          if (d > 0.0001) {
            const push = PLAYER_RADIUS - d;
            rx += (dx / d) * push;
            rz += (dz / d) * push;
          } else {
            rx += PLAYER_RADIUS;
          }
        }
      }
      return [rx, rz];
    };

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Animate flickering lantern always
      const flicker = 0.88 + Math.sin(now * 0.011) * 0.08 + Math.cos(now * 0.023) * 0.04;
      const oilRatio = Math.max(0.28, oilLeft / 100);
      const flareBoost = flareTimer > 0 ? 1.75 : 1.0;
      lanternPoint.intensity = 5.4 * oilRatio * flicker * flareBoost;
      lanternPoint.distance = (10.8 * oilRatio + (flareTimer > 0 ? 6.5 : 0));
      lanternSpot.intensity = 6.2 * oilRatio * flicker * flareBoost;
      lanternSpot.distance = (15.5 * oilRatio + (flareTimer > 0 ? 8 : 0));
      flameCone.scale.set(1, 0.85 + flicker * 0.25, 1);

      // Animate safe door swing
      if (safeOpened && safeDoorPivot.rotation.y > -Math.PI * 0.58) {
        safeDoorPivot.rotation.y = Math.max(-Math.PI * 0.58, safeDoorPivot.rotation.y - dt * 2.4);
      }

      // Animate doors smoothly
      for (const d of doors) {
        const target = d.isOpen ? d.openYaw : d.closedYaw;
        d.currentYaw += (target - d.currentYaw) * Math.min(1, dt * 6);
        d.pivot.rotation.y = d.currentYaw;
      }

      // Animate floating pickup items
      for (const it of worldItems) {
        if (it.picked) continue;
        it.bobPhase += dt * 2.4;
        it.mesh.rotation.y += dt * 1.1;
        it.mesh.position.y = it.pos.y + Math.sin(it.bobPhase) * 0.05;
      }

      if (stateRef.current === 'PLAYING' && !modalOpenRef.current) {
        elapsed += dt;
        if (Math.floor(elapsed) !== lastSecInt) {
          lastSecInt = Math.floor(elapsed);
          setElapsedSec(lastSecInt);
        }

        if (graceTimer > 0) graceTimer = Math.max(0, graceTimer - dt);
        if (flareTimer > 0) flareTimer = Math.max(0, flareTimer - dt);
        if (jumpscareTimer > 0) {
          jumpscareTimer = Math.max(0, jumpscareTimer - dt);
          if (jumpscareTimer <= 0) setJumpscareActive(false);
        }

        // Slow lantern oil burn (~160s per full tank)
        oilLeft = Math.max(8, oilLeft - dt * 0.58);
        const oilInt = Math.round(oilLeft);
        if (Math.abs(oilInt - lastOilInt) >= 2) {
          lastOilInt = oilInt;
          setOil(oilInt);
        }

        // Player movement
        const fwdInput = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
        const strafeInput = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
        const sprinting = Boolean(keys['ShiftLeft'] || keys['ShiftRight']) && !isCrouching && fwdInput > 0;
        const speed = isCrouching ? CROUCH_SPEED : sprinting ? SPRINT_SPEED : WALK_SPEED;

        const moving = fwdInput !== 0 || strafeInput !== 0;
        if (moving) {
          const sinY = Math.sin(yaw);
          const cosY = Math.cos(yaw);
          let vx = -sinY * fwdInput + cosY * strafeInput;
          let vz = -cosY * fwdInput - sinY * strafeInput;
          const len = Math.hypot(vx, vz) || 1;
          vx = (vx / len) * speed;
          vz = (vz / len) * speed;

          const [nx, nz] = resolveCollisions(playerPos.x + vx * dt, playerPos.z + vz * dt, playerPos.y);
          playerPos.x = nx;
          playerPos.z = nz;
          playerPos.y = sampleFloorY(playerPos.x, playerPos.z, playerPos.y);

          headBob += dt * (sprinting ? 12.5 : isCrouching ? 5.5 : 8.5);
          footstepAcc += dt * (sprinting ? 2.4 : isCrouching ? 0.9 : 1.65);
          if (footstepAcc >= 1) {
            footstepAcc = 0;
            if (soundRef.current) playHorrorFootstep(playerPos.y < 6);
          }
        } else {
          headBob += dt * 1.4;
        }

        // Keep fog eerily dense indoors, slightly clearer on the open moonlit rooftop!
        const isOnRoof = playerPos.y >= 6.4;
        const targetFog = isOnRoof ? 0.068 : 0.145;
        (scene.fog as THREE.FogExp2).density += (targetFog - (scene.fog as THREE.FogExp2).density) * Math.min(1, dt * 3);
        const fl: 0 | 1 | 2 = isOnRoof ? 2 : playerPos.y >= 2.2 ? 1 : 0;
        if (fl !== lastFloor) {
          lastFloor = fl;
          setFloorLabel(fl);
        }

        // Lantern sway & camera update
        const targetEye = isCrouching ? EYE_CROUCH : EYE_STAND;
        curEye += (targetEye - curEye) * Math.min(1, dt * 10);
        const bobY = moving ? Math.sin(headBob) * (sprinting ? 0.06 : 0.032) : Math.sin(headBob) * 0.012;
        const shakeX = jumpscareTimer > 0 ? (Math.random() - 0.5) * 0.22 : 0;
        const shakeY = jumpscareTimer > 0 ? (Math.random() - 0.5) * 0.22 : 0;

        camera.position.set(playerPos.x + shakeX, playerPos.y + curEye + bobY + shakeY, playerPos.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = yaw;
        camera.rotation.x = pitch;

        lanternGroup.position.set(
          0.32 + Math.sin(headBob * 0.5) * (moving ? 0.025 : 0.008),
          -0.34 + Math.cos(headBob) * (moving ? 0.022 : 0.006),
          -0.48
        );

        // Before picking up the Red Master Key:
        // The monster NEVER kills you — it only visits every 2 minutes (120s) to scare you and leaves!
        if (!finalChaseActive) {
          entityGroup.visible = false;
          if (elapsed >= nextDashAt && dashTimer <= 0) {
            nextDashAt = elapsed + 120;
            const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
            const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
            const center = playerPos.clone().addScaledVector(forward, 4.4);
            center.y = playerPos.y;
            dashStart.copy(center).addScaledVector(right, -4.6);
            dashEnd.copy(center).addScaledVector(right, 4.6);
            dashShadow.position.copy(dashStart);
            dashShadow.visible = true;
            dashTimer = 1.05;
            jumpscareTimer = 0.72;
            setJumpscareActive(true);
            scaresCount += 1;
            setScaresSurvived(scaresCount);
            if (soundRef.current) {
              playShadowDashWhoosh();
              playJumpscareScream();
            }
          }
          if (dashTimer > 0) {
            dashTimer = Math.max(0, dashTimer - dt);
            const p = 1 - dashTimer / 1.05;
            dashShadow.position.lerpVectors(dashStart, dashEnd, p);
            dashShadow.lookAt(camera.position.x, dashShadow.position.y, camera.position.z);
            if (dashTimer <= 0) dashShadow.visible = false;
          }
        } else {
          // FINAL CHASE after grabbing the Red Master Key: hunts relentlessly to KILL (1 life)!
          dashShadow.visible = false;
          entityGroup.visible = true;
          const distToPlayer = entityGroup.position.distanceTo(playerPos);
          entitySpeed = 3.35;
          const dirE = playerPos.clone().sub(entityGroup.position);
          const dE = dirE.length();
          if (dE > 0.05) {
            dirE.divideScalar(dE);
            entityGroup.position.addScaledVector(dirE, entitySpeed * dt);
            entityGroup.lookAt(camera.position.x, entityGroup.position.y, camera.position.z);
          }

          // Intense heartbeat during final escape chase!
          if (distToPlayer < 18) {
            const intensity = Math.max(0.35, 1 - distToPlayer / 18);
            heartbeatAcc += dt * (1.2 + intensity * 1.6);
            if (heartbeatAcc >= 1) {
              heartbeatAcc = 0;
              if (soundRef.current) playHeartbeat(intensity);
            }
          }

          // Lethal contact -> JUMPSCARE + INSTANT GAME OVER (1 life!)
          if (distToPlayer < 1.32 && graceTimer <= 0) {
            if (soundRef.current) playJumpscareScream();
            jumpscareTimer = 1.0;
            setJumpscareActive(true);
            scaresCount += 1;
            setScaresSurvived(scaresCount);
            chancesLeft = 0;
            setChances(0);
            setGameState('GAMEOVER');
            stateRef.current = 'GAMEOVER';
            document.exitPointerLock?.();
          }
        }

        // Contextual interact prompt under reticle
        let nextPrompt = '';
        for (const it of worldItems) {
          if (it.picked) continue;
          if (it.pos.distanceTo(new THREE.Vector3(playerPos.x, playerPos.y + 0.9, playerPos.z)) < 2.55) {
            const meta = ITEM_META[it.id];
            nextPrompt = langRef.current === 'ar' ? `[E] التقاط ${meta.nameAr}` : `[E] Pick up ${meta.nameEn}`;
            break;
          }
        }
        if (!nextPrompt && !safeOpened) {
          if (safeInteractPos.distanceTo(new THREE.Vector3(playerPos.x, playerPos.y + 1.0, playerPos.z)) < 2.6) {
            nextPrompt = langRef.current === 'ar' ? '[E] فتح الخزنة السرية' : '[E] Open Combination Safe';
          }
        }
        if (!nextPrompt) {
          for (const d of doors) {
            if (d.interactPos.distanceTo(new THREE.Vector3(playerPos.x, playerPos.y + 1.1, playerPos.z)) < 2.85) {
              if (d.lockedBy !== 'none') {
                nextPrompt = langRef.current === 'ar' ? `[E] ${d.labelAr}` : `[E] ${d.labelEn}`;
              } else {
                nextPrompt = langRef.current === 'ar' ? `[E] ${d.isOpen ? 'إغلاق' : 'فتح'} ${d.labelAr}` : `[E] ${d.isOpen ? 'Close' : 'Open'} ${d.labelEn}`;
              }
              break;
            }
          }
        }
        if (nextPrompt !== lastPrompt) {
          lastPrompt = nextPrompt;
          setPromptText(nextPrompt || null);
        }
      } else if (stateRef.current === 'MENU') {
        // Eerie gentle camera pan across the dark foyer on the title screen
        yaw = Math.sin(now * 0.00025) * 0.55;
        camera.position.set(0, 1.85, 7.2);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = yaw;
        camera.rotation.x = -0.05;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.exitPointerLock?.();
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [showToast]);

  const handleSafeDigit = (digit: string) => {
    if (safeInput.length >= 4) return;
    if (soundEnabled) playSafeBeep(true);
    const next = safeInput + digit;
    setSafeInput(next);
    setSafeError(false);
    if (next.length === 4) {
      if (next === safeCodeRef.current) {
        actionsRef.current.unlockSafe();
      } else {
        if (soundEnabled) playSafeBeep(false);
        setSafeError(true);
        window.setTimeout(() => setSafeInput(''), 550);
      }
    }
  };

  const renderItemIcon = (id: HorrorItemId) => {
    if (id === 'brass_key') return <KeyRound className="h-5 w-5 text-amber-300" />;
    if (id === 'red_master_key') return <KeyRound className="h-6 w-6 text-rose-400" />;
    if (id === 'crowbar') return <Hammer className="h-5 w-5 text-sky-300" />;
    if (id === 'code_note') return <FileText className="h-5 w-5 text-yellow-200" />;
    return <Droplets className="h-5 w-5 text-emerald-300" />;
  };

  const floorName =
    floorLabel === 2
      ? isAr ? 'السطح' : 'Rooftop'
      : floorLabel === 1
        ? isAr ? 'الطابق العلوي' : 'Upper Floor'
        : isAr ? 'الطابق الأرضي' : 'Ground Floor';

  return (
    <div className="relative h-screen w-full overflow-hidden bg-black select-none">
      {/* 3D WebGL Canvas */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Subtle Lantern Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 bg-[radial-gradient(circle_at_center,transparent_36%,rgba(0,0,0,0.78)_100%)]"
      />

      {/* FULL-SCREEN JUMPSCARE FLASH */}
      {jumpscareActive && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-rose-950/88 animate-pulse">
          <div className="flex flex-col items-center">
            <div className="relative h-64 w-52 rounded-full bg-black shadow-[0_0_90px_rgba(220,38,38,0.95)]">
              <span className="absolute left-12 top-24 h-6 w-6 rounded-full bg-rose-100 shadow-[0_0_24px_#ff2222]" />
              <span className="absolute right-12 top-24 h-6 w-6 rounded-full bg-rose-100 shadow-[0_0_24px_#ff2222]" />
              <span className="absolute bottom-14 left-1/2 h-14 w-12 -translate-x-1/2 rounded-full bg-rose-950/90" />
            </div>
          </div>
        </div>
      )}

      {/* Top Minimal HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-4">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              document.exitPointerLock?.();
              onExit();
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-black/75 px-3.5 text-xs font-semibold text-white hover:bg-zinc-900 cursor-pointer"
          >
            <BackArrow className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'خروج' : 'Exit'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label="Toggle Sound"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-black/75 text-white hover:bg-zinc-900 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <span className="rounded-lg border border-amber-500/35 bg-black/75 px-3 py-2 text-xs font-bold text-amber-300">
            {floorName}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* 1 Life Only */}
          <div className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/75 px-3 py-2">
            <Heart
              className={`h-4 w-4 ${chances > 0 ? 'fill-rose-500 text-rose-500' : 'text-zinc-700'}`}
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] font-bold text-rose-300">{chances > 0 ? '1' : '0'}</span>
          </div>

          {/* Lantern Oil Bar */}
          <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-black/75 px-3 py-2 text-xs font-bold text-amber-300">
            <Flame className="h-4 w-4" aria-hidden="true" />
            <div className="h-2 w-16 overflow-hidden rounded-full bg-white/15">
              <div
                style={{ width: `${oil}%` }}
                className={`h-full transition-all duration-200 ${oil > 30 ? 'bg-amber-400' : 'bg-rose-500 animate-pulse'}`}
              />
            </div>
            <span className="font-mono text-[11px]">{oil}%</span>
          </div>

          <span className="hidden rounded-lg border border-white/15 bg-black/75 px-3 py-2 font-mono text-xs text-zinc-300 sm:inline">
            {formatTime(elapsedSec)}
          </span>
        </div>
      </div>

      {/* Center Reticle + Context Interact Prompt */}
      {gameState === 'PLAYING' && !safeModalOpen && !noteOpen && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center">
          <div className="h-2 w-2 rounded-full bg-amber-200/80 shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
          {promptText && (
            <div className="mt-5 rounded-lg border border-amber-400/50 bg-black/82 px-4 py-1.5 text-xs font-bold text-amber-200 shadow-lg">
              {promptText}
            </div>
          )}
        </div>
      )}

      {/* Toast Message */}
      {toastMsg && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-40 -translate-x-1/2 rounded-xl border border-amber-400/50 bg-black/90 px-5 py-2 text-xs font-bold text-amber-200 shadow-xl">
          {toastMsg}
        </div>
      )}

      {/* Click-to-Lock Hint */}
      {gameState === 'PLAYING' && !pointerLocked && !safeModalOpen && !noteOpen && (
        <div className="pointer-events-none fixed left-1/2 top-32 z-20 -translate-x-1/2 rounded-lg border border-white/15 bg-black/80 px-3.5 py-1.5 text-[11px] text-zinc-200">
          {isAr ? 'اضغط داخل الشاشة لتحريك الكاميرا بالماوس' : 'Click inside to look around with mouse'}
        </div>
      )}

      {/* Bottom 4-Slot Inventory */}
      {gameState === 'PLAYING' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 p-4">
          <div className="pointer-events-auto flex items-center gap-2.5">
            {[0, 1, 2, 3].map((slotIdx) => {
              const item = inventory[slotIdx];
              const isSelected = slotIdx === selectedSlot;
              const meta = item ? ITEM_META[item.id] : null;
              return (
                <button
                  key={slotIdx}
                  type="button"
                  onClick={() => {
                    setSelectedSlot(slotIdx);
                    if (item?.id === 'code_note') {
                      setNoteOpen(true);
                      document.exitPointerLock?.();
                    } else if (item?.id === 'oil_flask') {
                      actionsRef.current.useOilIfSelected();
                    }
                  }}
                  className={`relative flex h-16 w-20 flex-col items-center justify-center rounded-xl border text-center transition-all cursor-pointer sm:w-24 ${
                    isSelected
                      ? 'border-amber-400 bg-zinc-900/95 ring-2 ring-amber-400/50'
                      : item && meta
                        ? `${meta.bg} text-white`
                        : 'border-white/15 bg-black/75 text-zinc-500'
                  }`}
                >
                  <span className="absolute left-1.5 top-1 font-mono text-[10px] text-zinc-400">
                    {slotIdx + 1}
                  </span>
                  {item && meta ? (
                    <>
                      {renderItemIcon(item.id)}
                      <span className={`mt-1 line-clamp-1 px-1 text-[9px] font-bold ${meta.color}`}>
                        {isAr ? meta.nameAr : meta.nameEn}
                      </span>
                    </>
                  ) : (
                    <span className="text-[10px] text-zinc-600">—</span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="text-[10px] font-medium text-zinc-400">
            {isAr
              ? `WASD: حركة · Shift: ركض · C: ${crouching ? 'وقوف' : 'انحناء'} · E: تفاعل · F: ومضة الفانوس · Q: إسقاط · 1–4: الحقيبة`
              : `WASD: Move · Shift: Sprint · C: ${crouching ? 'Stand' : 'Crouch'} · E: Interact · F: Flare · Q: Drop · 1–4: Slots`}
          </p>
        </div>
      )}

      {/* Interactive Safe Keypad Modal */}
      {safeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xs rounded-2xl border border-amber-500/45 bg-zinc-950 p-6 text-center text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-300">
                <Lock className="h-4 w-4" />
                {isAr ? 'الخزنة السرية' : 'Combination Safe'}
              </span>
              <button
                type="button"
                onClick={() => setSafeModalOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              className={`mt-4 rounded-xl border py-3 font-mono text-2xl font-black tracking-[0.45em] ${
                safeError ? 'border-rose-500 bg-rose-950/50 text-rose-300' : 'border-white/15 bg-black text-amber-300'
              }`}
              dir="ltr"
            >
              {safeInput.padEnd(4, '_')}
            </div>
            <p className="mt-2 text-[11px] text-zinc-400">
              {isAr ? 'ابحث عن ورقة الكود في مخزن السطح (العتلة تفتحه)' : 'Find the Code Note in the Rooftop Shed'}
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleSafeDigit(d)}
                  className="h-12 rounded-xl border border-white/15 bg-zinc-900 font-mono text-lg font-bold text-white hover:border-amber-400 hover:bg-zinc-800 cursor-pointer"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSafeInput((prev) => prev.slice(0, -1))}
                className="flex h-12 items-center justify-center rounded-xl border border-white/15 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                aria-label="Backspace"
              >
                <Delete className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => handleSafeDigit('0')}
                className="h-12 rounded-xl border border-white/15 bg-zinc-900 font-mono text-lg font-bold text-white hover:border-amber-400 hover:bg-zinc-800 cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => setSafeInput('')}
                className="h-12 rounded-xl border border-white/15 bg-zinc-900 text-xs font-bold text-rose-300 hover:bg-zinc-800 cursor-pointer"
              >
                C
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Safe Code Note Inspection Modal */}
      {noteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xs rounded-2xl border-2 border-amber-700/70 bg-[#f4e4bc] p-7 text-center text-stone-900 shadow-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-900">
              {isAr ? 'كود خزنة المكتبة' : 'Study Safe Code'}
            </p>
            <p className="mt-3 font-mono text-4xl font-black tracking-[0.25em] text-stone-950" dir="ltr">
              {safeCode}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-stone-700">
              {isAr
                ? 'استخدم هذا الرقم على الخزنة في مكتبة الطابق الأرضي للحصول على المفتاح الأحمر الكبير!'
                : 'Enter this code on the Study Safe downstairs to claim the RED MASTER KEY!'}
            </p>
            <button
              type="button"
              onClick={() => setNoteOpen(false)}
              className="mt-5 rounded-xl bg-stone-900 px-6 py-2.5 text-xs font-bold text-amber-200 hover:bg-stone-800 cursor-pointer"
            >
              {isAr ? 'حفظت الكود' : 'Got It'}
            </button>
          </div>
        </div>
      )}

      {/* Start Menu */}
      {gameState === 'MENU' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-amber-500/35 bg-zinc-950/95 p-7 text-center text-white shadow-2xl">
            <div className="mx-auto inline-flex items-center gap-2 rounded-lg bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300">
              <Flame className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'رعب منظور أول · فانوس · بيت كبير بسطح' : 'First-Person Horror · Flickering Lantern · Multi-Floor Manor'}</span>
            </div>
            <h1 className="font-display mt-3 text-4xl font-black text-amber-100">
              {isAr ? 'بيت الفانوس' : 'Lantern Manor'}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300">
              {isAr
                ? 'الظلام يملأ المنزل ولا يضيء أمامك سوى فانوسك الخافت. ابحث عن المفتاح النحاسي، ثم العتلة لفتح مخزن السطح والحصول على كود الخزنة، وخذ المفتاح الأحمر الكبير لتهرب قبل أن يمسك بك الظل!'
                : 'Only your flickering lantern lights the dark. Find the Brass Key, pry open the Rooftop Shed with the Crowbar for the Safe Code, unlock the Study Safe for the Big Red Master Key, and escape through the front door before the shadow catches you!'}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5 rounded-xl border border-white/10 bg-black/50 p-3.5 text-start text-xs text-zinc-300">
              <div><span className="font-bold text-amber-300">1–4</span> — {isAr ? 'حقيبة 4 أغراض' : '4-Slot Inventory'}</div>
              <div><span className="font-bold text-amber-300">E / Click</span> — {isAr ? 'أبواب / خزنة / التقاط' : 'Doors / Safe / Loot'}</div>
              <div><span className="font-bold text-amber-300">Shift / C</span> — {isAr ? 'ركض / انحناء' : 'Sprint / Crouch'}</div>
              <div><span className="font-bold text-rose-400">1 ♥</span> — {isAr ? 'روح واحدة: يخيفك كل دقيقتين ويقتلك بعد المفتاح الأحمر' : '1 life: scares every 2 min, hunts after Red Key'}</div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => actionsRef.current.startGame()}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-amber-500 px-8 py-3 text-base font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                <Play className="h-5 w-5" aria-hidden="true" />
                <span>{isAr ? 'ادخل البيت' : 'Enter the Manor'}</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="min-h-[48px] rounded-xl border border-white/15 bg-white/6 px-6 py-3 text-sm font-semibold text-white hover:bg-white/12 cursor-pointer"
              >
                {isAr ? 'رجوع للموقع' : 'Back to Site'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ESCAPED / VICTORY */}
      {gameState === 'ESCAPED' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-emerald-950/85 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-emerald-400/50 bg-zinc-950 p-8 text-center text-white shadow-2xl">
            <Trophy className="mx-auto h-14 w-14 text-amber-400" aria-hidden="true" />
            <h2 className="font-display mt-3 text-4xl font-black text-emerald-400">
              {isAr ? 'نجحت!' : 'YOU ESCAPED!'}
            </h2>
            <p className="mt-2 text-sm text-zinc-300">
              {isAr
                ? 'فتحت الباب الرئيسي بالمفتاح الأحمر الكبير وخرجت حياً من بيت الفانوس!'
                : 'You unlocked the front exit with the RED MASTER KEY and escaped Lantern Manor!'}
            </p>
            <p className="mt-3 font-mono text-sm font-bold text-amber-300 tabular-nums">
              {isAr
                ? `الوقت: ${formatTime(elapsedSec)} · الفزعات: ${scaresSurvived}`
                : `Time: ${formatTime(elapsedSec)} · Scares Survived: ${scaresSurvived}`}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => actionsRef.current.startGame()}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-500 px-7 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'العب مجدداً (توزيع جديد)' : 'Play Again (New Code)'}</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="min-h-[46px] rounded-xl border border-white/15 bg-white/8 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/15 cursor-pointer"
              >
                {isAr ? 'رجوع' : 'Exit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER */}
      {gameState === 'GAMEOVER' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-rose-950/88 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/50 bg-zinc-950 p-8 text-center text-white shadow-2xl">
            <h2 className="font-display text-3xl font-black text-rose-400">
              {isAr ? 'أمسك بك الظل...' : 'CAUGHT IN THE DARK'}
            </h2>
            <p className="mt-2 text-sm text-zinc-300">
              {isAr
                ? 'حاول إغلاق الأبواب خلفك والركض للسطح أو الانحناء لتنجو!'
                : 'Close doors behind you, crouch near shadows, and hurry back to the exit!'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => actionsRef.current.startGame()}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-500 px-7 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'حاول مرة أخرى' : 'Try Again'}</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="min-h-[46px] rounded-xl border border-white/15 bg-white/8 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/15 cursor-pointer"
              >
                {isAr ? 'رجوع' : 'Exit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
