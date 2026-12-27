import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  ArrowRight,
  Crosshair,
  Flame,
  Grid2x2,
  RotateCcw,
  Shield,
  Skull,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import {
  ShooterOnlinePanel,
  type OnlineLobbyStatus,
} from './shooter/ShooterOnlinePanel';
import type { Language, ShooterMode, ShooterWeaponId } from '../types';
import {
  playEmptyClick,
  playExplosionSound,
  playGrenadeThrowSound,
  playGunshot,
  playHitmarkerSound,
  playKillSound,
  playLevelUpSound,
  playPlayerHurtSound,
  playReloadSound,
  playSlideSound,
  playWeaponSwitchSound,
} from '../utils/shooterAudio';
import {
  NPC_PROFILES,
  buildNpcModel,
  buildWeaponViewModel,
  type BuiltNpcModel,
  type BuiltViewModel,
} from './shooter/shooterModels';
import { createArenaTextures } from './shooter/shooterTextures';
import {
  arenaRadiusAt,
  buildDisplacedTerrainMesh,
  buildOrganicArenaGround,
  terrainHeightAt,
} from './shooter/shooterTerrain';
import {
  DEFAULT_QUICK_SLOTS,
  WEAPONS_25,
  WEAPON_BY_ID,
  WEAPON_IDS,
  createInitialAmmo25,
  type WeaponSpec,
} from './shooter/shooterWeapons';

interface ShooterGameViewProps {
  lang: Language;
  initialMode?: ShooterMode;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onExit: () => void;
}

interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
}

interface NpcEntity {
  id: number;
  name: string;
  team: 'alpha' | 'bravo';
  weapon: WeaponSpec;
  model: BuiltNpcModel;
  pos: THREE.Vector3;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  deathTilt: number;
  patrolTarget: THREE.Vector3;
  fireCooldown: number;
  walkPhase: number;
  flashTimer: number;
  hitFlashTimer: number;
}

interface Tracer {
  line: THREE.Line;
  life: number;
  maxLife: number;
}

interface KillFeedItem {
  id: number;
  attacker: string;
  attackerColor: string;
  victim: string;
  weapon: string;
  headshot: boolean;
}

const BEST_KILLS_KEY = 'saha_alasila_shooter_best_kills_v1';
const BEST_GG_TIME_KEY = 'saha_alasila_shooter_best_gg_sec_v1';
const HEAL_INTERVAL_SEC = 8;
const HEAL_AMOUNT = 20;
const MEDKIT_SPAWN_INTERVAL_SEC = 10;
const MEDKIT_HEAL_AMOUNT = 10;
const GRENADE_COOLDOWN_SEC = 10;
const GRENADE_DAMAGE = 50;
const GRENADE_FUSE_SEC = 1.55;
const GRENADE_RADIUS = 8.5;
const EYE_HEIGHT = 1.68;
const SLIDE_EYE_HEIGHT = 0.88;
const PLAYER_RADIUS = 0.52;
const GRAVITY = 24;
const JUMP_SPEED = 8.8;
const SLIDE_DURATION = 0.64;
const SLIDE_COOLDOWN = 0.85;
const NPC_COUNT = 10;

// Assign real distinct weapons to each of the 10 realistic soldiers
const NPC_WEAPON_IDS: ShooterWeaponId[] = [
  'ak47',
  'm4a1',
  'mp5',
  'scar',
  'awp',
  'm870',
  'm249',
  'p90',
  'sr25',
  'spas12',
];

// 10 distinct home sectors spread widely across ALL hills, flanks, and corners of the 112x112 map
const NPC_HOME_SECTORS: Array<[number, number]> = [
  [-42, -38], // NW Ridge
  [42, -38],  // NE Command Hill
  [-42, 18],  // SW Sandstone Flank
  [42, 18],   // SE Industrial Flank
  [0, -42],   // North Sniper Ridge
  [-24, -6],  // West Container Yard
  [24, 6],    // East Container Yard
  [-12, -26], // Mid-North West Slope
  [14, -22],  // Mid-North East Slope
  [36, 40],   // Far South-East Hill
];

const SPAWN_POINTS: Array<[number, number]> = [
  [-46, -46],
  [46, -46],
  [-46, 46],
  [46, 46],
  [0, -48],
  [0, 48],
  [-48, 0],
  [48, 0],
  [-28, -36],
  [28, 36],
  [-32, 24],
  [32, -24],
  [-22, -8],
  [22, 8],
  [-14, 16],
  [14, -16],
];

function loadNumber(key: string): number {
  try {
    const v = Number(localStorage.getItem(key));
    return Number.isFinite(v) && v > 0 ? v : 0;
  } catch {
    return 0;
  }
}

function saveNumber(key: string, val: number): void {
  try {
    localStorage.setItem(key, String(val));
  } catch {
    // Ignore storage quota
  }
}

// Reusable scratch objects (zero GC in render loop)
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _origin = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _toNpc = new THREE.Vector3();
const _npcEye = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _shotTarget = new THREE.Vector3();
const _ndcCenter = new THREE.Vector2(0, 0);
const _raycaster = new THREE.Raycaster();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

export function ShooterGameView({
  lang,
  initialMode = 'standard',
  soundEnabled,
  onToggleSound,
  onExit,
}: ShooterGameViewProps) {
  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [mode, setMode] = useState<ShooterMode>(initialMode);
  const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'DEAD' | 'VICTORY'>('MENU');
  const [pointerLocked, setPointerLocked] = useState(false);
  const [activeWeapon, setActiveWeapon] = useState<ShooterWeaponId>('m4a1');
  const [ammo, setAmmo] = useState(createInitialAmmo25);
  const [reloading, setReloading] = useState(false);
  const [reloadPct, setReloadPct] = useState(0);
  const [hp, setHp] = useState(100);
  const [healCountdown, setHealCountdown] = useState(HEAL_INTERVAL_SEC);
  const [healFlash, setHealFlash] = useState(false);
  const [lastHealGain, setLastHealGain] = useState(HEAL_AMOUNT);
  const [medkitActive, setMedkitActive] = useState(false);
  const [medkitCountdown, setMedkitCountdown] = useState(MEDKIT_SPAWN_INTERVAL_SEC);
  const [kills, setKills] = useState(0);
  const [headshots, setHeadshots] = useState(0);
  const [bestKills, setBestKills] = useState<number>(() => loadNumber(BEST_KILLS_KEY));
  const [bestGgSec, setBestGgSec] = useState<number>(() => loadNumber(BEST_GG_TIME_KEY));
  const [ggTier, setGgTier] = useState(1); // 1..25
  const [ggBanner, setGgBanner] = useState<string | null>(null);
  const [victorySec, setVictorySec] = useState(0);
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [isAds, setIsAds] = useState(false);
  const [sniperZoomHigh, setSniperZoomHigh] = useState(false);
  const [isSliding, setIsSliding] = useState(false);
  const [slideReadyPct, setSlideReadyPct] = useState(100);
  const [grenadeCd, setGrenadeCd] = useState(0);
  const [hitmarker, setHitmarker] = useState<'normal' | 'head' | null>(null);
  const [damageFlash, setDamageFlash] = useState(false);
  const [killFeed, setKillFeed] = useState<KillFeedItem[]>([]);
  const [crosshairSpread, setCrosshairSpread] = useState(6);

  // Online 1v1 (no Google login, WebSocket room codes, zero NPCs)
  const [nickname, setNickname] = useState(() => {
    try {
      return localStorage.getItem('saha_shooter_nick_v1') || '';
    } catch {
      return '';
    }
  });
  const [onlineLobbyStatus, setOnlineLobbyStatus] = useState<OnlineLobbyStatus>('idle');
  const [onlineRoomCode, setOnlineRoomCode] = useState<string | null>(null);
  const [onlineIsHost, setOnlineIsHost] = useState(false);
  const [onlineOpponentName, setOnlineOpponentName] = useState<string | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [onlineMyKills, setOnlineMyKills] = useState(0);
  const [onlineOppKills, setOnlineOppKills] = useState(0);
  const [onlineTargetKills, setOnlineTargetKills] = useState(5);
  const [onlineDead, setOnlineDead] = useState(false);
  const [onlineWinner, setOnlineWinner] = useState<'me' | 'opp' | null>(null);

  const nicknameRef = useRef(nickname);
  nicknameRef.current = nickname;
  const handleChangeNickname = useCallback((val: string) => {
    setNickname(val);
    try {
      localStorage.setItem('saha_shooter_nick_v1', val);
    } catch {
      // ignore storage errors
    }
  }, []);

  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const langRef = useRef(lang);
  langRef.current = lang;
  const modeRef = useRef<ShooterMode>(mode);
  modeRef.current = mode;
  const stateRef = useRef(gameState);
  stateRef.current = gameState;
  const armoryOpenRef = useRef(armoryOpen);
  armoryOpenRef.current = armoryOpen;

  const actionsRef = useRef<{
    startPlay: (chosenMode: ShooterMode) => void;
    respawnPlayer: () => void;
    selectWeapon: (w: ShooterWeaponId) => void;
    triggerReload: () => void;
    triggerSlide: () => void;
    toggleAds: () => void;
    toggleSniperZoom: () => void;
    toggleArmory: () => void;
    throwGrenade: () => void;
    createOnlineRoom: () => void;
    joinOnlineRoom: (code: string) => void;
    startOnlineMatch: () => void;
    rematchOnline: () => void;
    leaveOnlineRoom: () => void;
  }>({
    startPlay: () => {},
    respawnPlayer: () => {},
    selectWeapon: () => {},
    triggerReload: () => {},
    triggerSlide: () => {},
    toggleAds: () => {},
    toggleSniperZoom: () => {},
    toggleArmory: () => {},
    throwGrenade: () => {},
    createOnlineRoom: () => {},
    joinOnlineRoom: () => {},
    startOnlineMatch: () => {},
    rematchOnline: () => {},
    leaveOnlineRoom: () => {},
  });

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const scene = new THREE.Scene();
    const horizonColor = new THREE.Color(0x9a856b);
    scene.background = horizonColor;
    scene.fog = new THREE.Fog(0x9a856b, 48, 225);

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(75, width / height, 0.08, 360);
    const startY = terrainHeightAt(0, 34) + EYE_HEIGHT;
    camera.position.set(0, startY, 34);
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createArenaTextures(maxAniso);

    // Golden-hour sky dome
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(280, 24, 16),
      new THREE.MeshBasicMaterial({ map: textures.skyMap, side: THREE.BackSide, fog: false })
    );
    scene.add(skyDome);

    // Richer Golden-Hour Daylight Rig + Muzzle Light + Drifting Dust Motes
    const hemi = new THREE.HemisphereLight(0x9ec5f0, 0x5c4330, 0.92);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffe1b5, 2.05);
    sun.position.set(58, 66, 38);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 12;
    sun.shadow.camera.far = 210;
    sun.shadow.camera.left = -68;
    sun.shadow.camera.right = 68;
    sun.shadow.camera.top = 68;
    sun.shadow.camera.bottom = -68;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0x88b4e8, 0.62);
    rim.position.set(-48, 28, -54);
    scene.add(rim);

    // Dynamic muzzle flash point light so shooting illuminates nearby walls & weapon
    const muzzleLight = new THREE.PointLight(0xffb703, 0, 14, 2);
    muzzleLight.position.set(0.25, -0.1, -0.9);
    camera.add(muzzleLight);

    // Ambient sunlit floating canyon dust motes for atmosphere
    const dustCount = isSoftwareGl ? 60 : 180;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 56;
      dustPos[i * 3] = Math.cos(a) * r;
      dustPos[i * 3 + 1] = 1.5 + Math.random() * 11;
      dustPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        color: 0xffe8c2,
        size: 0.22,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    scene.add(dustPoints);

    // Materials with vertexColors enabled on terrain for elevation shading
    const outerGroundMat = new THREE.MeshStandardMaterial({
      map: textures.outerSandMap,
      roughness: 0.96,
      metalness: 0.02,
      vertexColors: true,
    });
    // Reset ground texture repeat to (1,1) because buildOrganicArenaGround generates world-meter UVs
    textures.groundMap.repeat.set(1, 1);
    textures.groundMap.needsUpdate = true;

    const courtyardMat = new THREE.MeshStandardMaterial({
      map: textures.groundMap,
      roughness: 0.9,
      metalness: 0.04,
      vertexColors: true,
    });
    const concreteWallMat = new THREE.MeshStandardMaterial({
      map: textures.concreteWallMap,
      bumpMap: textures.concreteBumpMap,
      bumpScale: 0.08,
      roughness: 0.88,
      metalness: 0.06,
    });
    const brickWallMat = new THREE.MeshStandardMaterial({
      map: textures.brickWallMap,
      bumpMap: textures.brickBumpMap,
      bumpScale: 0.1,
      roughness: 0.9,
      metalness: 0.04,
    });
    const sandstoneWallMat = new THREE.MeshStandardMaterial({
      map: textures.sandstoneWallMap,
      bumpMap: textures.concreteBumpMap,
      bumpScale: 0.06,
      roughness: 0.9,
      metalness: 0.03,
    });
    const crateMat = new THREE.MeshStandardMaterial({
      map: textures.crateWoodMap,
      bumpMap: textures.crateBumpMap,
      bumpScale: 0.06,
      roughness: 0.82,
      metalness: 0.06,
    });
    const redContainerMat = new THREE.MeshStandardMaterial({
      map: textures.containerRedMap,
      roughness: 0.58,
      metalness: 0.44,
    });
    const blueContainerMat = new THREE.MeshStandardMaterial({
      map: textures.containerBlueMap,
      roughness: 0.58,
      metalness: 0.44,
    });
    const oliveContainerMat = new THREE.MeshStandardMaterial({
      map: textures.containerOliveMap,
      roughness: 0.62,
      metalness: 0.36,
    });
    const sandbagMat = new THREE.MeshStandardMaterial({
      map: textures.sandbagMap,
      roughness: 0.94,
      metalness: 0.02,
    });
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x262d36,
      roughness: 0.38,
      metalness: 0.84,
    });

    // Undulating Outer Desert Terrain (rolling canyon hills surrounding the arena)
    const outerTerrain = buildDisplacedTerrainMesh(480, 56, outerGroundMat, 0.32);
    outerTerrain.position.y = -0.35;
    scene.add(outerTerrain);

    // Organic Non-Square Canyon Basin Ground (irregular perimeter between ~47m and ~71m radius)
    const floor = buildOrganicArenaGround(28, 72, courtyardMat, 0.36);
    scene.add(floor);

    const colliders: AABB[] = [];
    const occluders: THREE.Object3D[] = [floor];

    // Places every obstacle firmly seated into the slope at (x, z) so nothing ever floats!
    const addBoxObstacle = (
      x: number,
      z: number,
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      extraYOffset = 0,
      sinkDepth = 1.6
    ) => {
      const groundY = terrainHeightAt(x, z);
      const totalH = h + sinkDepth;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), mat);
      mesh.position.set(x, groundY + extraYOffset + h / 2 - sinkDepth / 2, z);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = true;
      scene.add(mesh);
      occluders.push(mesh);
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        maxY: groundY + extraYOffset + h,
      });
      return mesh;
    };

    // Natural overlapping rugged rocky canyon cliff boulders ringing the organic non-square perimeter
    const rockColors = [0x6b4f3a, 0x594130, 0x4d4640, 0x75573f];
    const rockMaterials = rockColors.map(
      (hex) =>
        new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.96,
          metalness: 0.03,
          flatShading: true,
        })
    );
    const boulderGeo = new THREE.DodecahedronGeometry(1, 1);
    const boulderCount = 46;
    for (let i = 0; i < boulderCount; i++) {
      const angle = (i / boulderCount) * Math.PI * 2 + Math.sin(i * 2.13) * 0.05;
      const rimR = arenaRadiusAt(angle) + 2.4 + (i % 3 === 0 ? 1.4 : 0);
      const rx = Math.cos(angle) * rimR;
      const rz = Math.sin(angle) * rimR;
      const gy = terrainHeightAt(rx, rz);

      const scaleW = 6.2 + ((i * 7) % 5) * 1.15;
      const scaleH = 12 + ((i * 11) % 7) * 2.4;
      const scaleD = 5.8 + ((i * 5) % 4) * 1.2;

      const boulder = new THREE.Mesh(boulderGeo, rockMaterials[i % rockMaterials.length]);
      boulder.position.set(rx, gy + scaleH * 0.24 - 2.6, rz);
      boulder.scale.set(scaleW, scaleH * 0.56, scaleD);
      boulder.rotation.set(
        ((i * 13) % 10) * 0.08,
        angle + ((i * 3) % 7) * 0.25,
        ((i * 9) % 10) * 0.06
      );
      boulder.castShadow = !isSoftwareGl;
      boulder.receiveShadow = true;
      scene.add(boulder);
      occluders.push(boulder);
    }

    // Secondary outer stepped rock ridges for cinematic depth beyond the rim
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2 + 0.17;
      const farR = arenaRadiusAt(angle) + 12 + (i % 2) * 5;
      const fx = Math.cos(angle) * farR;
      const fz = Math.sin(angle) * farR;
      const fgy = terrainHeightAt(fx, fz);
      const ridge = new THREE.Mesh(boulderGeo, rockMaterials[(i + 1) % rockMaterials.length]);
      ridge.position.set(fx, fgy + 6.5, fz);
      ridge.scale.set(11 + (i % 4) * 2.2, 11 + (i % 3) * 3.5, 9 + (i % 3) * 2);
      ridge.rotation.y = angle + 0.4;
      ridge.receiveShadow = true;
      scene.add(ridge);
    }

    // Sunken Central Pit low tactical bunker & flanking side retaining barriers
    addBoxObstacle(-5.5, 0, 2.2, 1.5, 5.2, sandbagMat);
    addBoxObstacle(5.5, 0, 2.2, 1.5, 5.2, sandbagMat);
    addBoxObstacle(0, 0, 3.2, 1.35, 3.2, crateMat);

    // Clear Left Flanking Corridor (x ≈ -39) & Right Flanking Corridor (x ≈ +39) guide walls
    addBoxObstacle(-34.5, -14, 1.8, 2.4, 9.0, concreteWallMat, 0, 2.2);
    addBoxObstacle(-34.5, 14, 1.8, 2.4, 9.0, concreteWallMat, 0, 2.2);
    addBoxObstacle(-44.0, -4, 1.8, 2.8, 12.0, sandstoneWallMat, 0, 2.4);
    addBoxObstacle(-44.0, 14, 1.8, 2.6, 9.0, sandstoneWallMat, 0, 2.4);

    addBoxObstacle(34.5, -14, 1.8, 2.4, 9.0, concreteWallMat, 0, 2.2);
    addBoxObstacle(34.5, 14, 1.8, 2.4, 9.0, concreteWallMat, 0, 2.2);
    addBoxObstacle(44.0, -4, 1.8, 2.8, 12.0, sandstoneWallMat, 0, 2.4);
    addBoxObstacle(44.0, 14, 1.8, 2.6, 9.0, sandstoneWallMat, 0, 2.4);

    // Tactical lane guide beacons framing the sunken pit entry & left/right paths
    const laneBeaconMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const beaconSpots: Array<[number, number]> = [
      [-10, -10],
      [10, -10],
      [-10, 10],
      [10, 10],
      [-39, -24],
      [-39, 24],
      [39, -24],
      [39, 24],
    ];
    for (const [bx, bz] of beaconSpots) {
      const bgy = terrainHeightAt(bx, bz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.4, 8), darkSteelMat);
      post.position.set(bx, bgy + 0.65, bz);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), laneBeaconMat);
      tip.position.set(bx, bgy + 1.42, bz);
      scene.add(post, tip);
    }

    // Visual sunken-pit walkway markers flush with terrain slopes
    const makeRampVisual = (x: number, z: number, w: number, len: number, rotY: number, tiltX: number) => {
      const gy = terrainHeightAt(x, z);
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, len), concreteWallMat);
      ramp.position.set(x, gy - 0.02, z);
      ramp.rotation.set(tiltX, rotY, 0);
      ramp.receiveShadow = true;
      scene.add(ramp);
    };
    makeRampVisual(0, -11, 5.2, 8.5, 0, 0.22);
    makeRampVisual(0, 11, 5.2, 8.5, 0, -0.22);

    // 4 Brick / Concrete / Sandstone Warehouses seated into rolling terrain
    addBoxObstacle(-26, -24, 15, 5.2, 2.2, brickWallMat, 0, 2.8);
    addBoxObstacle(-32, -16, 2.2, 5.2, 14, brickWallMat, 0, 2.8);
    addBoxObstacle(-20, -18, 2.2, 4.4, 8, brickWallMat, 0, 2.8);

    addBoxObstacle(26, -24, 16, 4.8, 2.2, concreteWallMat, 0, 2.8);
    addBoxObstacle(33, -15, 2.2, 4.8, 16, concreteWallMat, 0, 2.8);
    addBoxObstacle(20, -16, 2.2, 3.2, 8, sandstoneWallMat, 0, 2.8);

    addBoxObstacle(-26, 24, 14, 4.6, 2.2, sandstoneWallMat, 0, 2.8);
    addBoxObstacle(-32, 15, 2.2, 4.6, 15, sandstoneWallMat, 0, 2.8);
    addBoxObstacle(-20, 17, 2.2, 3.4, 8, concreteWallMat, 0, 2.8);

    addBoxObstacle(26, 24, 16, 5.0, 2.2, brickWallMat, 0, 2.8);
    addBoxObstacle(33, 15, 2.2, 5.0, 15, brickWallMat, 0, 2.8);
    addBoxObstacle(20, 16, 2.2, 3.6, 9, concreteWallMat, 0, 2.8);

    // Stacked Shipping Container Yards
    addBoxObstacle(-17, -9, 3.0, 3.0, 8.5, blueContainerMat, 0, 2.0);
    addBoxObstacle(-17, -9, 2.8, 2.7, 7.6, oliveContainerMat, 3.0, 0.2);
    addBoxObstacle(17, 9, 3.0, 3.0, 8.5, blueContainerMat, 0, 2.0);
    addBoxObstacle(17, 9, 2.8, 2.7, 7.6, redContainerMat, 3.0, 0.2);

    addBoxObstacle(18, -12, 7.8, 3.0, 3.0, redContainerMat, 0, 2.0);
    addBoxObstacle(-18, 12, 7.8, 3.0, 3.0, oliveContainerMat, 0, 2.0);
    addBoxObstacle(-42, 0, 3.0, 3.0, 9.5, redContainerMat, 0, 2.2);
    addBoxObstacle(42, 0, 3.0, 3.0, 9.5, blueContainerMat, 0, 2.2);
    addBoxObstacle(0, -40, 9.5, 3.0, 3.0, oliveContainerMat, 0, 2.2);
    addBoxObstacle(0, 40, 9.5, 3.0, 3.0, redContainerMat, 0, 2.2);

    // Sandbag bunkers perched on ridges
    addBoxObstacle(-7.5, -18, 4.6, 1.4, 1.4, sandbagMat);
    addBoxObstacle(7.5, 18, 4.6, 1.4, 1.4, sandbagMat);
    addBoxObstacle(-18, 7.5, 1.4, 1.4, 4.6, sandbagMat);
    addBoxObstacle(18, -7.5, 1.4, 1.4, 4.6, sandbagMat);
    addBoxObstacle(0, -28, 5.6, 1.4, 1.6, sandbagMat);
    addBoxObstacle(0, 28, 5.6, 1.4, 1.6, sandbagMat);

    // Dark Wooden Ammo Crate Stacks
    const crateStacks: Array<[number, number, number, number, number]> = [
      [-9, 8, 2.2, 1.45, 2.2],
      [-9, 10.2, 1.9, 2.4, 1.9],
      [9, -8, 2.2, 1.45, 2.2],
      [9, -10.2, 1.9, 2.4, 1.9],
      [-28, 0, 2.4, 1.9, 2.4],
      [28, 0, 2.4, 1.9, 2.4],
      [0, -16, 2.6, 1.5, 2.6],
      [0, 16, 2.6, 1.5, 2.6],
      [-40, -34, 2.8, 2.2, 2.8],
      [40, 34, 2.8, 2.2, 2.8],
      [40, -34, 2.8, 2.2, 2.8],
      [-40, 34, 2.8, 2.2, 2.8],
    ];
    for (const [cx, cz, w, h, d] of crateStacks) {
      addBoxObstacle(cx, cz, w, h, d, crateMat);
    }

    // Outer rocky canyon ridge silhouettes
    const mesaColors = [0x6e4f38, 0x5c422f, 0x7c5c43, 0x4e3a2b];
    for (let i = 0; i < 22; i++) {
      const angle = (i / 22) * Math.PI * 2;
      const dist = 108 + (i % 4) * 18;
      const h = 22 + (i % 5) * 9;
      const rad = 20 + (i % 3) * 8;
      const rx = Math.cos(angle) * dist;
      const rz = Math.sin(angle) * dist;
      const ry = terrainHeightAt(rx, rz);
      const rock = new THREE.Mesh(
        new THREE.ConeGeometry(rad, h, 7),
        new THREE.MeshStandardMaterial({
          color: mesaColors[i % mesaColors.length],
          roughness: 0.97,
          metalness: 0.02,
          flatShading: true,
        })
      );
      rock.position.set(rx, ry + h / 2 - 6, rz);
      rock.rotation.y = angle * 1.3;
      scene.add(rock);
    }

    // Tactical Utility Poles with warm amber bulbs grounded on terrain
    const lampSpots: Array<[number, number]> = [
      [-10, -32],
      [10, -32],
      [-10, 32],
      [10, 32],
      [-32, -10],
      [32, -10],
      [-32, 10],
      [32, 10],
    ];
    const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xffd27d });
    for (const [lx, lz] of lampSpots) {
      const gy = terrainHeightAt(lx, lz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 7.6, 8), darkSteelMat);
      pole.position.set(lx, gy + 3.4, lz);
      pole.castShadow = !isSoftwareGl;
      scene.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.14), darkSteelMat);
      arm.position.set(lx + (lx < 0 ? 0.65 : -0.65), gy + 7.1, lz);
      scene.add(arm);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.25), lampBulbMat);
      bulb.position.set(lx + (lx < 0 ? 1.2 : -1.2), gy + 6.96, lz);
      scene.add(bulb);
    }

    // Pre-build ALL 25 composite weapon viewmodels attached to camera
    const viewModels = {} as Record<ShooterWeaponId, BuiltViewModel>;
    for (const spec of WEAPONS_25) {
      const vm = buildWeaponViewModel(spec, false);
      vm.group.visible = spec.id === 'm4a1';
      camera.add(vm.group);
      viewModels[spec.id] = vm;
    }

    const npcs: NpcEntity[] = [];
    const npcHitTargets: THREE.Object3D[] = [];

    const clampToBasin = (x: number, z: number, margin: number): [number, number] => {
      const angle = Math.atan2(z, x);
      const maxR = Math.max(8, arenaRadiusAt(angle) - margin);
      const dist = Math.hypot(x, z);
      if (dist > maxR) {
        const s = maxR / dist;
        return [x * s, z * s];
      }
      return [x, z];
    };

    const pickSpawn = (px: number, pz: number, excludeId = -1): THREE.Vector3 => {
      // Score every candidate spawn by keeping safe distance from player AND maximizing distance from other soldiers
      let bestPoint = SPAWN_POINTS[0];
      let bestScore = -Infinity;
      for (const sp of SPAWN_POINTS) {
        const [cx, cz] = clampToBasin(sp[0], sp[1], 7.5);
        const distPlayer = Math.hypot(cx - px, cz - pz);
        if (distPlayer < 16) continue;
        let minNpcDist = 999;
        for (const other of npcs) {
          if (!other.alive || other.id === excludeId) continue;
          const d = Math.hypot(cx - other.pos.x, cz - other.pos.z);
          if (d < minNpcDist) minNpcDist = d;
        }
        const score = minNpcDist * 1.6 + Math.min(distPlayer, 52) * 0.4 + Math.random() * 14;
        if (score > bestScore) {
          bestScore = score;
          bestPoint = [cx, cz];
        }
      }
      const [sx, sz] = clampToBasin(
        bestPoint[0] + (Math.random() - 0.5) * 4.5,
        bestPoint[1] + (Math.random() - 0.5) * 4.5,
        6.5
      );
      return new THREE.Vector3(sx, terrainHeightAt(sx, sz), sz);
    };

    const pickPatrol = (npcId: number): THREE.Vector3 => {
      // 70% roam around own wide sector (radius ~26m), 30% cross to a new random zone inside the canyon basin
      const useSector = Math.random() < 0.7;
      const sector = NPC_HOME_SECTORS[npcId % NPC_HOME_SECTORS.length];
      let rawX: number;
      let rawZ: number;
      if (useSector) {
        rawX = sector[0] + (Math.random() - 0.5) * 46;
        rawZ = sector[1] + (Math.random() - 0.5) * 46;
      } else {
        const randAngle = Math.random() * Math.PI * 2;
        const randR = Math.random() * (arenaRadiusAt(randAngle) - 8);
        rawX = Math.cos(randAngle) * randR;
        rawZ = Math.sin(randAngle) * randR;
      }
      const [tx, tz] = clampToBasin(rawX, rawZ, 7);
      return new THREE.Vector3(tx, terrainHeightAt(tx, tz), tz);
    };

    // Build 10 realistic weapon-holding named tactical soldiers split into 2 rival teams (Alpha vs Bravo, 5v5)
    for (let i = 0; i < NPC_COUNT; i++) {
      const profile = NPC_PROFILES[i % NPC_PROFILES.length];
      const npcWeapon = WEAPON_BY_ID[NPC_WEAPON_IDS[i % NPC_WEAPON_IDS.length]];
      const model = buildNpcModel(i, profile, npcWeapon, textures.contactShadowMap);
      const home = NPC_HOME_SECTORS[i % NPC_HOME_SECTORS.length];
      const [sx, sz] = clampToBasin(
        home[0] + (Math.random() - 0.5) * 6,
        home[1] + (Math.random() - 0.5) * 6,
        7
      );
      const spawn = new THREE.Vector3(sx, terrainHeightAt(sx, sz), sz);
      model.root.position.copy(spawn);
      scene.add(model.root);
      npcHitTargets.push(model.bodyMesh, model.headMesh);
      npcs.push({
        id: i,
        name: profile.name,
        team: i % 2 === 0 ? 'alpha' : 'bravo',
        weapon: npcWeapon,
        model,
        pos: spawn.clone(),
        hp: 100,
        maxHp: 100,
        alive: true,
        respawnTimer: 0,
        deathTilt: 0,
        patrolTarget: pickPatrol(i),
        fireCooldown: 0.9 + Math.random() * 1.4,
        walkPhase: Math.random() * Math.PI * 2,
        flashTimer: 0,
        hitFlashTimer: 0,
      });
    }

    // Build 1 dedicated live human opponent soldier for Online 1v1 (hidden in bot modes)
    const oppModel = buildNpcModel(
      99,
      {
        name: 'RIVAL',
        vestHex: 0x7c3aed,
        suitHex: 0x2e1065,
        helmetHex: 0x4c1d95,
        visorHex: 0xf43f5e,
      },
      WEAPON_BY_ID.m4a1,
      textures.contactShadowMap
    );
    oppModel.root.visible = false;
    oppModel.bodyMesh.userData = { isOpponent: true, isHead: false };
    oppModel.headMesh.userData = { isOpponent: true, isHead: true };
    scene.add(oppModel.root);
    const opponentHitTargets: THREE.Object3D[] = [oppModel.bodyMesh, oppModel.headMesh];

    // Live online 1v1 simulation state
    let ws: WebSocket | null = null;
    let onlineMyId = '';
    let onlineOppName = 'RIVAL';
    let onlineMatchDead = false;
    let onlineOppAlive = true;
    let onlineOppHp = 100;
    let onlineOppWalkPhase = 0;
    let onlineOppFlashTimer = 0;
    let onlineOppHitFlashTimer = 0;
    let onlineOppDeathTilt = 0;
    const onlineOppTargetPos = new THREE.Vector3(0, terrainHeightAt(0, -34), -34);
    const onlineOppCurrentPos = new THREE.Vector3(0, terrainHeightAt(0, -34), -34);
    let onlineOppTargetYaw = Math.PI;
    let onlineOppCurrentYaw = Math.PI;
    let onlineStateSendAcc = 0;

    const setNpcsVisible = (visible: boolean) => {
      for (const npc of npcs) {
        npc.model.root.visible = visible;
      }
    };

    const updateOppHpBar = (hpVal: number) => {
      const ratio = Math.max(0, Math.min(1, hpVal / 100));
      oppModel.hpBarFill.scale.x = Math.max(0.01, ratio);
      oppModel.hpBarFill.position.x = -(1 - ratio) * 0.43;
      const barMat = oppModel.hpBarFill.material as THREE.MeshBasicMaterial;
      barMat.color.setHex(ratio > 0.55 ? 0x22c55e : ratio > 0.25 ? 0xf59e0b : 0xef4444);
    };

    const wsSend = (payload: Record<string, unknown>) => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload));
      }
    };

    const tracers: Tracer[] = [];
    const spawnTracer = (from: THREE.Vector3, to: THREE.Vector3, colorHex: number) => {
      const geo = new THREE.BufferGeometry().setFromPoints([from.clone(), to.clone()]);
      const mat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.92,
      });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      tracers.push({ line, life: 0.085, maxLife: 0.085 });
    };

    // Hardcore-only 3D Medkit Pickup (+10 HP, spawns randomly every 10 seconds!)
    const medkitGroup = new THREE.Group();
    const medBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.58, 0.68),
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.35,
        metalness: 0.15,
        emissive: 0x10b981,
        emissiveIntensity: 0.25,
      })
    );
    medkitGroup.add(medBox);
    const crossMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    const crossTopA = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.14), crossMat);
    crossTopA.position.y = 0.31;
    medkitGroup.add(crossTopA);
    const crossTopB = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.42), crossMat);
    crossTopB.position.y = 0.31;
    medkitGroup.add(crossTopB);
    const crossSideA = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.72), crossMat);
    medkitGroup.add(crossSideA);
    const crossSideB = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.72), crossMat);
    medkitGroup.add(crossSideB);
    const medBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.48, 9.5, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    medBeacon.position.y = 4.6;
    medkitGroup.add(medBeacon);
    const medRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.02, 24),
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      })
    );
    medRing.rotation.x = -Math.PI / 2;
    medRing.position.y = -0.32;
    medkitGroup.add(medRing);
    medkitGroup.visible = false;
    scene.add(medkitGroup);

    const medkitPos = new THREE.Vector3();
    let medkitSpawned = false;
    let medkitTimer = 0;
    let lastMedkitCountdown = MEDKIT_SPAWN_INTERVAL_SEC;

    // Frag Grenade system (G key, 10s cooldown, 50 splash damage)
    interface ActiveGrenade {
      mesh: THREE.Group;
      led: THREE.Mesh;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      fuse: number;
      isRemote?: boolean;
    }
    interface ExplosionVfx {
      group: THREE.Group;
      fireball: THREE.Mesh;
      ring: THREE.Mesh;
      light: THREE.PointLight;
      age: number;
      maxAge: number;
    }
    const grenades: ActiveGrenade[] = [];
    const explosions: ExplosionVfx[] = [];
    let grenadeCooldownTimer = 0;
    let lastGrenadeCdInt = 0;
    let screenShake = 0;

    const grenadeBodyMat = new THREE.MeshStandardMaterial({
      color: 0x3f4d36,
      roughness: 0.55,
      metalness: 0.35,
    });
    const grenadeSpoonMat = new THREE.MeshStandardMaterial({
      color: 0x1e2428,
      roughness: 0.35,
      metalness: 0.8,
    });

    // Player & simulation state
    const playerPos = new THREE.Vector3(0, startY, 34);
    const playerVel = new THREE.Vector3();
    let yaw = 0;
    let pitch = 0;
    let onGround = true;
    let playerHp = 100;
    let maxPlayerHp = 100;
    let healTimer = 0;
    let healFlashTimer = 0;
    let lastHealCountdown = HEAL_INTERVAL_SEC;
    let totalKills = 0;
    let totalHeadshots = 0;
    let currentBestKills = loadNumber(BEST_KILLS_KEY);
    let currentBestGg = loadNumber(BEST_GG_TIME_KEY);
    let ggIndex = 0; // 0..24
    let ggStartTime = 0;
    let ggBannerTimer = 0;
    let currentWeapon: ShooterWeaponId = 'm4a1';
    let localAmmo = createInitialAmmo25();

    // Slide state
    let slideTimer = 0;
    let slideCooldown = 0;
    let slideDirX = 0;
    let slideDirZ = -1;
    let currentEyeHeight = EYE_HEIGHT;
    let camRoll = 0;
    let lastSlidePct = 100;

    let firing = false;
    let adsActive = false;
    let highZoom = false;
    let fireTimer = 0;
    let reloadTimer = 0;
    let isReloading = false;
    let weaponKick = 0;
    let muzzleTimer = 0;
    let bobTime = 0;
    let killFeedCounter = 0;
    let hitmarkerTimer = 0;
    let damageFlashTimer = 0;
    let lastCrosshair = 6;
    const keys: Record<string, boolean> = {};

    const syncActiveAmmoUI = () => {
      setAmmo((prev) => ({
        ...prev,
        [currentWeapon]: { ...localAmmo[currentWeapon] },
      }));
    };

    const resolveHorizontalCollision = (pos: THREE.Vector3, radius: number, entityBottomY: number) => {
      const angle = Math.atan2(pos.z, pos.x);
      const maxR = Math.max(8, arenaRadiusAt(angle) - radius - 2.6);
      const dist = Math.hypot(pos.x, pos.z);
      if (dist > maxR) {
        const s = maxR / dist;
        pos.x *= s;
        pos.z *= s;
      }

      for (const c of colliders) {
        if (entityBottomY >= c.maxY - 0.15) continue;
        const closestX = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
        const closestZ = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = radius - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            const left = Math.abs(pos.x - c.minX);
            const right = Math.abs(c.maxX - pos.x);
            const front = Math.abs(pos.z - c.minZ);
            const back = Math.abs(c.maxZ - pos.z);
            const minEdge = Math.min(left, right, front, back);
            if (minEdge === left) pos.x = c.minX - radius;
            else if (minEdge === right) pos.x = c.maxX + radius;
            else if (minEdge === front) pos.z = c.minZ - radius;
            else pos.z = c.maxZ + radius;
          }
        }
      }
    };

    const getFloorHeightAt = (x: number, z: number, feetY: number): number => {
      let floorY = terrainHeightAt(x, z);
      for (const c of colliders) {
        if (
          x > c.minX - PLAYER_RADIUS * 0.6 &&
          x < c.maxX + PLAYER_RADIUS * 0.6 &&
          z > c.minZ - PLAYER_RADIUS * 0.6 &&
          z < c.maxZ + PLAYER_RADIUS * 0.6 &&
          feetY >= c.maxY - 0.6
        ) {
          if (c.maxY > floorY) floorY = c.maxY;
        }
      }
      return floorY;
    };

    const applyWeaponVisibility = (next: ShooterWeaponId) => {
      for (const id of WEAPON_IDS) {
        viewModels[id].group.visible = id === next;
      }
    };

    const selectWeapon = (next: ShooterWeaponId, force = false) => {
      if (modeRef.current === 'gungame' && !force) return; // Locked to progression ladder in Gun Game!
      if (currentWeapon === next && !force) return;
      currentWeapon = next;
      isReloading = false;
      reloadTimer = 0;
      fireTimer = 0.1;
      if (WEAPON_BY_ID[next].scopeType !== 'sniper') {
        highZoom = false;
        setSniperZoomHigh(false);
      }
      setReloading(false);
      setReloadPct(0);
      setActiveWeapon(next);
      applyWeaponVisibility(next);
      syncActiveAmmoUI();
      if (soundRef.current && !force) playWeaponSwitchSound();
    };

    const applyLightingForMode = (m: ShooterMode) => {
      if (m === 'hardcore') {
        scene.fog = new THREE.Fog(0x7c6854, 42, 195);
        scene.background = new THREE.Color(0x7c6854);
        sun.intensity = 1.65;
        hemi.intensity = 0.7;
        renderer.toneMappingExposure = 0.94;
      } else {
        scene.fog = new THREE.Fog(0xb4997a, 54, 245);
        scene.background = new THREE.Color(0xb4997a);
        sun.intensity = 2.05;
        hemi.intensity = 0.92;
        renderer.toneMappingExposure = 1.05;
      }
    };

    const triggerSlide = () => {
      if (stateRef.current !== 'PLAYING' || armoryOpenRef.current) return;
      if (slideTimer > 0 || slideCooldown > 0 || !onGround) return;

      _forward.set(0, 0, -1).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).normalize();
      _right.set(1, 0, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).normalize();
      _move.set(0, 0, 0);
      if (keys['KeyW'] || keys['ArrowUp']) _move.add(_forward);
      if (keys['KeyS'] || keys['ArrowDown']) _move.sub(_forward);
      if (keys['KeyD'] || keys['ArrowRight']) _move.add(_right);
      if (keys['KeyA'] || keys['ArrowLeft']) _move.sub(_right);

      if (_move.lengthSq() < 0.01) {
        _move.copy(_forward);
      } else {
        _move.normalize();
      }
      slideDirX = _move.x;
      slideDirZ = _move.z;
      slideTimer = SLIDE_DURATION;
      slideCooldown = SLIDE_DURATION + SLIDE_COOLDOWN;
      setIsSliding(true);
      if (soundRef.current) playSlideSound();
    };

    const toggleAds = () => {
      if (stateRef.current !== 'PLAYING' || armoryOpenRef.current) return;
      adsActive = !adsActive;
      setIsAds(adsActive);
    };

    const toggleSniperZoom = () => {
      if (WEAPON_BY_ID[currentWeapon].scopeType !== 'sniper' || !adsActive) return;
      highZoom = !highZoom;
      setSniperZoomHigh(highZoom);
    };

    const toggleArmory = () => {
      if (stateRef.current !== 'PLAYING' || modeRef.current === 'gungame') return;
      const next = !armoryOpenRef.current;
      armoryOpenRef.current = next;
      setArmoryOpen(next);
      if (next) {
        firing = false;
        adsActive = false;
        setIsAds(false);
        document.exitPointerLock?.();
      }
    };

    const triggerReload = () => {
      if (isReloading || stateRef.current !== 'PLAYING') return;
      const spec = WEAPON_BY_ID[currentWeapon];
      const bucket = localAmmo[currentWeapon];
      if (bucket.mag >= spec.magSize || bucket.reserve <= 0) return;
      isReloading = true;
      reloadTimer = spec.reloadMs / 1000;
      setReloading(true);
      setReloadPct(0);
      if (soundRef.current) playReloadSound();
    };

    const detonateGrenade = (center: THREE.Vector3, isRemote = false) => {
      if (soundRef.current) playExplosionSound();

      // Explosion VFX (fireball + shockwave ring + point light)
      const group = new THREE.Group();
      group.position.copy(center);
      const fireball = new THREE.Mesh(
        new THREE.SphereGeometry(1.1, 14, 12),
        new THREE.MeshBasicMaterial({
          color: 0xff8c1a,
          transparent: true,
          opacity: 0.95,
          depthWrite: false,
        })
      );
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.6, 1.35, 28),
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = Math.max(0.18, terrainHeightAt(center.x, center.z) - center.y + 0.25);
      const light = new THREE.PointLight(0xff7b00, 14, 24);
      light.position.y = 0.8;
      group.add(fireball, ring, light);
      scene.add(group);
      explosions.push({ group, fireball, ring, light, age: 0, maxAge: 0.65 });

      // Camera shake proportional to proximity
      const pDist = center.distanceTo(playerPos);
      if (pDist < 28) {
        screenShake = Math.max(screenShake, (1 - pDist / 28) * 0.42);
      }

      // Online 1v1: server applies authoritative splash damage against opponent
      if (modeRef.current === 'online_1v1') {
        if (!isRemote) {
          wsSend({
            type: 'grenade_explode',
            cx: center.x,
            cy: center.y,
            cz: center.z,
          });
        }
        return;
      }

      // Splash damage (50 dmg inside core radius, smooth falloff to 8.5m)
      let hitAny = false;
      for (const npc of npcs) {
        if (!npc.alive) continue;
        const d = Math.hypot(npc.pos.x - center.x, npc.pos.z - center.z);
        if (d > GRENADE_RADIUS) continue;
        const falloff = d <= 5.5 ? 1 : Math.max(0.4, 1 - (d - 5.5) / (GRENADE_RADIUS - 5.5));
        const dmg = Math.round(GRENADE_DAMAGE * falloff);
        npc.hp -= dmg;
        npc.hitFlashTimer = 0.18;
        hitAny = true;

        const ratio = Math.max(0, npc.hp / npc.maxHp);
        npc.model.hpBarFill.scale.x = Math.max(0.01, ratio);
        npc.model.hpBarFill.position.x = -(1 - ratio) * 0.43;
        const barMat = npc.model.hpBarFill.material as THREE.MeshBasicMaterial;
        barMat.color.setHex(ratio > 0.55 ? 0x22c55e : ratio > 0.25 ? 0xf59e0b : 0xef4444);

        if (npc.hp <= 0) {
          npc.alive = false;
          npc.respawnTimer = modeRef.current === 'hardcore' ? 2.2 : 2.8;
          npc.deathTilt = 0;
          npc.model.labelGroup.visible = false;
          npc.model.contactShadow.visible = false;
          totalKills += 1;
          setKills(totalKills);
          if (totalKills > currentBestKills) {
            currentBestKills = totalKills;
            saveNumber(BEST_KILLS_KEY, currentBestKills);
            setBestKills(currentBestKills);
          }
          if (soundRef.current) playKillSound();
          killFeedCounter += 1;
          const feedItem: KillFeedItem = {
            id: killFeedCounter,
            attacker: langRef.current === 'ar' ? 'أنت' : 'YOU',
            attackerColor: 'text-amber-400',
            victim: npc.name,
            weapon: langRef.current === 'ar' ? 'قنبلة' : 'FRAG',
            headshot: false,
          };
          setKillFeed((prev) => [feedItem, ...prev].slice(0, 5));

          if (modeRef.current === 'gungame' && stateRef.current === 'PLAYING') {
            if (ggIndex >= WEAPONS_25.length - 1) {
              const elapsed = Math.round((performance.now() - ggStartTime) / 1000);
              setVictorySec(elapsed);
              if (currentBestGg === 0 || elapsed < currentBestGg) {
                currentBestGg = elapsed;
                saveNumber(BEST_GG_TIME_KEY, elapsed);
                setBestGgSec(elapsed);
              }
              if (soundRef.current) playLevelUpSound();
              setGameState('VICTORY');
              stateRef.current = 'VICTORY';
              firing = false;
              adsActive = false;
              setIsAds(false);
              document.exitPointerLock?.();
            } else {
              ggIndex += 1;
              const nextSpec = WEAPONS_25[ggIndex];
              localAmmo[nextSpec.id] = {
                mag: nextSpec.magSize,
                reserve: nextSpec.reserveAmmo,
              };
              setGgTier(ggIndex + 1);
              selectWeapon(nextSpec.id, true);
              ggBannerTimer = 1.9;
              setGgBanner(langRef.current === 'ar' ? nextSpec.nameAr : nextSpec.nameEn);
              if (soundRef.current) playLevelUpSound();
            }
          }
        }
      }

      // Mild self-splash only when standing very close to own grenade
      if (stateRef.current === 'PLAYING' && pDist < 3.4) {
        const selfDmg = Math.round(25 * (1 - pDist / 3.4));
        if (selfDmg > 0) {
          playerHp = Math.max(1, playerHp - selfDmg);
          damageFlashTimer = 0.22;
          setDamageFlash(true);
          setHp(Math.round(playerHp));
          if (soundRef.current) playPlayerHurtSound();
        }
      }

      if (hitAny) {
        hitmarkerTimer = 0.22;
        setHitmarker('head');
        if (soundRef.current) playHitmarkerSound(true);
      }
    };

    const spawnGrenadeMesh = (startPos: THREE.Vector3, vel: THREE.Vector3, isRemote = false) => {
      const gGroup = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), grenadeBodyMat);
      body.scale.set(0.95, 1.15, 0.95);
      const spoon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.19, 0.04), grenadeSpoonMat);
      spoon.position.set(0.08, 0.04, 0);
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 8, 8),
        new THREE.MeshBasicMaterial({ color: isRemote ? 0xf97316 : 0xff2222 })
      );
      led.position.set(0, 0.17, 0);
      gGroup.add(body, spoon, led);
      gGroup.position.copy(startPos);
      scene.add(gGroup);

      grenades.push({
        mesh: gGroup,
        led,
        pos: startPos.clone(),
        vel: vel.clone(),
        fuse: GRENADE_FUSE_SEC,
        isRemote,
      });
    };

    const throwGrenade = () => {
      if (stateRef.current !== 'PLAYING' || armoryOpenRef.current || onlineMatchDead) return;
      if (grenadeCooldownTimer > 0) return;

      grenadeCooldownTimer = GRENADE_COOLDOWN_SEC;
      lastGrenadeCdInt = GRENADE_COOLDOWN_SEC;
      setGrenadeCd(GRENADE_COOLDOWN_SEC);
      if (soundRef.current) playGrenadeThrowSound();

      _raycaster.setFromCamera(_ndcCenter, camera);
      const throwDir = _raycaster.ray.direction.clone().normalize();
      const startPos = camera.position.clone().addScaledVector(throwDir, 0.85);
      startPos.y -= 0.14;
      const vel = throwDir.multiplyScalar(22);
      vel.y += 6.2;

      spawnGrenadeMesh(startPos, vel, false);

      if (modeRef.current === 'online_1v1') {
        wsSend({
          type: 'grenade',
          sx: startPos.x,
          sy: startPos.y,
          sz: startPos.z,
          vx: vel.x,
          vy: vel.y,
          vz: vel.z,
        });
      }
    };

    const fireShot = () => {
      if (onlineMatchDead) return;
      const spec = WEAPON_BY_ID[currentWeapon];
      const bucket = localAmmo[currentWeapon];
      if (isReloading || fireTimer > 0) return;

      if (bucket.mag <= 0) {
        fireTimer = 0.25;
        if (soundRef.current) playEmptyClick();
        if (bucket.reserve > 0) triggerReload();
        return;
      }

      bucket.mag -= 1;
      syncActiveAmmoUI();
      fireTimer = spec.fireRateMs / 1000;
      weaponKick = Math.min(0.26, weaponKick + spec.recoilKick);
      muzzleTimer = 0.055;
      pitch = THREE.MathUtils.clamp(pitch + spec.camRecoil * (adsActive ? 0.5 : 1), -1.45, 1.45);
      yaw += (Math.random() - 0.5) * spec.camRecoil * 0.42;
      if (soundRef.current) playGunshot(spec.archetype, 1, Boolean(spec.hasSuppressor));

      const vm = viewModels[currentWeapon];
      vm.muzzlePoint.getWorldPosition(_origin);
      const tracerColor =
        spec.archetype === 'sniper'
          ? 0xfef08a
          : spec.archetype === 'dmr'
            ? 0xfde047
            : spec.archetype === 'lmg'
              ? 0xfb923c
              : 0xffb703;

      const dmgMult = modeRef.current === 'hardcore' ? 1.75 : 1;
      let anyHit = false;
      let anyHead = false;

      for (let p = 0; p < spec.pellets; p++) {
        const spreadScale = adsActive ? (spec.scopeType === 'sniper' ? 0.04 : 0.24) : 1;
        _raycaster.setFromCamera(_ndcCenter, camera);
        _dir.copy(_raycaster.ray.direction);
        _dir.x += (Math.random() - 0.5) * spec.spread * spreadScale;
        _dir.y += (Math.random() - 0.5) * spec.spread * spreadScale;
        _dir.z += (Math.random() - 0.5) * spec.spread * spreadScale;
        _dir.normalize();
        _raycaster.set(camera.position, _dir);
        _raycaster.far = 230;

        const wallHits = _raycaster.intersectObjects(occluders, false);
        const wallDist = wallHits.length > 0 ? wallHits[0].distance : 185;
        const endPoint =
          wallHits.length > 0 ? wallHits[0].point : _origin.clone().addScaledVector(_dir, 145);

        if (modeRef.current === 'online_1v1') {
          let hitOpp = false;
          if (onlineOppAlive && oppModel.root.visible) {
            const oppHits = _raycaster.intersectObjects(opponentHitTargets, true);
            for (const h of oppHits) {
              if (h.distance >= wallDist) break;
              const data = h.object.userData as { isOpponent?: boolean; isHead?: boolean };
              if (!data.isOpponent) continue;
              hitOpp = true;
              anyHit = true;
              const isHead = Boolean(data.isHead);
              if (isHead) anyHead = true;
              onlineOppHitFlashTimer = 0.14;
              spawnTracer(_origin, h.point, tracerColor);
              wsSend({
                type: 'shoot',
                fx: _origin.x,
                fy: _origin.y,
                fz: _origin.z,
                tx: h.point.x,
                ty: h.point.y,
                tz: h.point.z,
                weaponId: currentWeapon,
                color: tracerColor,
              });
              wsSend({
                type: 'hit',
                weaponId: currentWeapon,
                headshot: isHead,
              });
              break;
            }
          }
          if (!hitOpp) {
            spawnTracer(_origin, endPoint, tracerColor);
            wsSend({
              type: 'shoot',
              fx: _origin.x,
              fy: _origin.y,
              fz: _origin.z,
              tx: endPoint.x,
              ty: endPoint.y,
              tz: endPoint.z,
              weaponId: currentWeapon,
              color: tracerColor,
            });
          }
          continue;
        }

        const hits = _raycaster.intersectObjects(npcHitTargets, true);
        let hitNpc = false;
        for (const h of hits) {
          if (h.distance >= wallDist) break;
          const data = h.object.userData as { npcId?: number; isHead?: boolean };
          if (data.npcId === undefined) continue;
          const npc = npcs[data.npcId];
          if (!npc || !npc.alive) continue;

          hitNpc = true;
          anyHit = true;
          const isHead = Boolean(data.isHead);
          if (isHead) anyHead = true;
          const dmg = Math.round(spec.damage * dmgMult * (isHead ? spec.headshotMult : 1));
          npc.hp -= dmg;
          npc.hitFlashTimer = 0.14;
          spawnTracer(_origin, h.point, tracerColor);

          const ratio = Math.max(0, npc.hp / npc.maxHp);
          npc.model.hpBarFill.scale.x = Math.max(0.01, ratio);
          npc.model.hpBarFill.position.x = -(1 - ratio) * 0.43;
          const barMat = npc.model.hpBarFill.material as THREE.MeshBasicMaterial;
          barMat.color.setHex(ratio > 0.55 ? 0x22c55e : ratio > 0.25 ? 0xf59e0b : 0xef4444);

          if (npc.hp <= 0) {
            npc.alive = false;
            npc.respawnTimer = modeRef.current === 'hardcore' ? 2.2 : 2.8;
            npc.deathTilt = 0;
            npc.model.labelGroup.visible = false;
            npc.model.contactShadow.visible = false;
            totalKills += 1;
            if (isHead) totalHeadshots += 1;
            setKills(totalKills);
            setHeadshots(totalHeadshots);
            if (totalKills > currentBestKills) {
              currentBestKills = totalKills;
              saveNumber(BEST_KILLS_KEY, currentBestKills);
              setBestKills(currentBestKills);
            }
            if (soundRef.current) playKillSound();
            killFeedCounter += 1;
            const feedItem: KillFeedItem = {
              id: killFeedCounter,
              attacker: langRef.current === 'ar' ? 'أنت' : 'YOU',
              attackerColor: 'text-amber-400',
              victim: npc.name,
              weapon: langRef.current === 'ar' ? spec.shortAr : spec.shortEn,
              headshot: isHead,
            };
            setKillFeed((prev) => [feedItem, ...prev].slice(0, 5));

            // GUN GAME PROGRESSION: upgrade weapon after EVERY kill!
            if (modeRef.current === 'gungame') {
              if (ggIndex >= WEAPONS_25.length - 1) {
                const elapsed = Math.round((performance.now() - ggStartTime) / 1000);
                setVictorySec(elapsed);
                if (currentBestGg === 0 || elapsed < currentBestGg) {
                  currentBestGg = elapsed;
                  saveNumber(BEST_GG_TIME_KEY, elapsed);
                  setBestGgSec(elapsed);
                }
                if (soundRef.current) playLevelUpSound();
                setGameState('VICTORY');
                stateRef.current = 'VICTORY';
                firing = false;
                adsActive = false;
                setIsAds(false);
                document.exitPointerLock?.();
              } else {
                ggIndex += 1;
                const nextSpec = WEAPONS_25[ggIndex];
                localAmmo[nextSpec.id] = {
                  mag: nextSpec.magSize,
                  reserve: nextSpec.reserveAmmo,
                };
                setGgTier(ggIndex + 1);
                selectWeapon(nextSpec.id, true);
                ggBannerTimer = 1.9;
                setGgBanner(langRef.current === 'ar' ? nextSpec.nameAr : nextSpec.nameEn);
                if (soundRef.current) playLevelUpSound();
              }
            }
          }
          break;
        }

        if (!hitNpc) {
          spawnTracer(_origin, endPoint, tracerColor);
        }
      }

      if (anyHit) {
        hitmarkerTimer = 0.16;
        setHitmarker(anyHead ? 'head' : 'normal');
        if (soundRef.current) playHitmarkerSound(anyHead);
      }

      if (bucket.mag === 0 && bucket.reserve > 0 && stateRef.current === 'PLAYING') {
        triggerReload();
      }
    };

    const isClearOfObstacles = (x: number, z: number, pad = 1.6): boolean => {
      for (const c of colliders) {
        if (x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad) {
          return false;
        }
      }
      return true;
    };

    const pickFreshNpcPosition = (
      px: number,
      pz: number,
      placed: Array<{ x: number; z: number }>
    ): THREE.Vector3 => {
      // Try random polar positions across the entire organic canyon basin so enemies never repeat the same spots
      for (let attempt = 0; attempt < 60; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const maxR = Math.max(12, arenaRadiusAt(angle) - 8);
        const rad = 10 + Math.sqrt(Math.random()) * (maxR - 10);
        const [x, z] = clampToBasin(Math.cos(angle) * rad, Math.sin(angle) * rad, 7.5);
        if (Math.hypot(x - px, z - pz) < 18) continue;
        if (!isClearOfObstacles(x, z, 1.5)) continue;
        let tooClose = false;
        for (const p of placed) {
          if (Math.hypot(x - p.x, z - p.z) < 12) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;
        placed.push({ x, z });
        return new THREE.Vector3(x, terrainHeightAt(x, z), z);
      }
      // Fallback: pick any basin-clamped spawn far from player
      const fallback = pickSpawn(px, pz);
      placed.push({ x: fallback.x, z: fallback.z });
      return fallback;
    };

    const clearAllTracers = () => {
      for (let i = tracers.length - 1; i >= 0; i--) {
        const tr = tracers[i];
        scene.remove(tr.line);
        tr.line.geometry.dispose();
        (tr.line.material as THREE.LineBasicMaterial).dispose();
      }
      tracers.length = 0;
    };

    const resetSession = (chosenMode: ShooterMode) => {
      modeRef.current = chosenMode;
      setMode(chosenMode);
      applyLightingForMode(chosenMode);

      clearAllTracers();
      for (const g of grenades) scene.remove(g.mesh);
      grenades.length = 0;
      for (const ex of explosions) {
        scene.remove(ex.group);
        ex.fireball.geometry.dispose();
        (ex.fireball.material as THREE.MeshBasicMaterial).dispose();
        ex.ring.geometry.dispose();
        (ex.ring.material as THREE.MeshBasicMaterial).dispose();
      }
      explosions.length = 0;
      grenadeCooldownTimer = 0;
      lastGrenadeCdInt = 0;
      setGrenadeCd(0);
      screenShake = 0;

      maxPlayerHp = 100;
      playerHp = maxPlayerHp;
      setHp(playerHp);
      setLastHealGain(chosenMode === 'hardcore' ? MEDKIT_HEAL_AMOUNT : HEAL_AMOUNT);
      medkitSpawned = false;
      medkitTimer = 0;
      lastMedkitCountdown = MEDKIT_SPAWN_INTERVAL_SEC;
      medkitGroup.visible = false;
      setMedkitActive(false);
      setMedkitCountdown(MEDKIT_SPAWN_INTERVAL_SEC);
      totalKills = 0;
      totalHeadshots = 0;
      setKills(0);
      setHeadshots(0);
      setKillFeed([]);

      const sy = terrainHeightAt(0, 34) + EYE_HEIGHT;
      playerPos.set(0, sy, 34);
      playerVel.set(0, 0, 0);
      onGround = true;
      currentEyeHeight = EYE_HEIGHT;
      slideTimer = 0;
      slideCooldown = 0;
      camRoll = 0;
      lastSlidePct = 100;
      setIsSliding(false);
      setSlideReadyPct(100);
      yaw = 0;
      pitch = 0;
      firing = false;
      adsActive = false;
      setIsAds(false);
      highZoom = false;
      setSniperZoomHigh(false);
      fireTimer = 0;
      weaponKick = 0;
      muzzleTimer = 0;
      bobTime = 0;
      hitmarkerTimer = 0;
      setHitmarker(null);
      damageFlashTimer = 0;
      setDamageFlash(false);
      healTimer = 0;
      healFlashTimer = 0;
      lastHealCountdown = HEAL_INTERVAL_SEC;
      setHealCountdown(HEAL_INTERVAL_SEC);
      setHealFlash(false);
      isReloading = false;
      reloadTimer = 0;
      setReloading(false);
      setReloadPct(0);
      setArmoryOpen(false);
      armoryOpenRef.current = false;
      setGgBanner(null);
      ggBannerTimer = 0;
      localAmmo = createInitialAmmo25();
      setAmmo(localAmmo);

      if (chosenMode === 'gungame') {
        ggIndex = 0;
        ggStartTime = performance.now();
        setGgTier(1);
        selectWeapon(WEAPONS_25[0].id, true);
      } else {
        ggIndex = 0;
        setGgTier(1);
        selectWeapon('m4a1', true);
      }

      // In online_1v1: hide ALL NPCs; in solo modes: hide opponent soldier & show NPCs!
      const isOnline = chosenMode === 'online_1v1';
      setNpcsVisible(!isOnline);
      oppModel.root.visible = isOnline;
      onlineMatchDead = false;
      setOnlineDead(false);
      setOnlineWinner(null);

      // Freshly randomize EVERY soldier's position, team engagement cooldown, HP, and patrol target across the basin
      if (!isOnline) {
        const placedPositions: Array<{ x: number; z: number }> = [];
        for (const npc of npcs) {
          const sp = pickFreshNpcPosition(playerPos.x, playerPos.z, placedPositions);
          npc.pos.copy(sp);
          npc.hp = npc.maxHp;
          npc.alive = true;
          npc.respawnTimer = 0;
          npc.deathTilt = 0;
          npc.flashTimer = 0;
          npc.hitFlashTimer = 0;
          npc.fireCooldown = 0.8 + Math.random() * 1.4;
          npc.walkPhase = Math.random() * Math.PI * 2;
          npc.patrolTarget.copy(pickPatrol(npc.id));
          const bMat = npc.model.bodyMesh.material as THREE.MeshStandardMaterial;
          bMat.emissive.setHex(0x000000);
          bMat.emissiveIntensity = 0;
          (npc.model.muzzleFlash.material as THREE.MeshBasicMaterial).opacity = 0;
          npc.model.root.position.copy(sp);
          npc.model.root.rotation.set(0, Math.random() * Math.PI * 2, 0);
          npc.model.labelGroup.visible = true;
          npc.model.contactShadow.visible = true;
          npc.model.hpBarFill.scale.x = 1;
          npc.model.hpBarFill.position.x = 0;
          (npc.model.hpBarFill.material as THREE.MeshBasicMaterial).color.setHex(0x22c55e);
        }
      }
    };

    const requestLock = () => {
      if (document.pointerLockElement !== renderer.domElement) {
        renderer.domElement.requestPointerLock?.();
      }
    };

    const disconnectSocket = () => {
      if (ws) {
        try {
          wsSend({ type: 'leave_room' });
          ws.close();
        } catch {
          // ignore close errors
        }
        ws = null;
      }
      oppModel.root.visible = false;
      setNpcsVisible(true);
      setOnlineLobbyStatus('idle');
      setOnlineRoomCode(null);
      setOnlineOpponentName(null);
      setOnlineIsHost(false);
      setOnlineDead(false);
    };

    const ensureSocket = (onOpenSend: () => void) => {
      setOnlineError(null);
      if (ws && ws.readyState === WebSocket.OPEN) {
        onOpenSend();
        return;
      }
      if (ws) {
        try { ws.close(); } catch { /* ignore */ }
      }
      setOnlineLobbyStatus('connecting');
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${proto}//${window.location.host}/ws/shooter`);
      ws = socket;

      socket.onopen = () => {
        onOpenSend();
      };

      socket.onerror = () => {
        setOnlineError(
          langRef.current === 'ar' ? 'تعذّر الاتصال بخادم اللعب المباشر.' : 'Failed to connect to multiplayer server.'
        );
        setOnlineLobbyStatus('idle');
      };

      socket.onclose = () => {
        if (ws === socket) {
          ws = null;
          setOnlineLobbyStatus('idle');
        }
      };

      socket.onmessage = (evt) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(evt.data));
        } catch {
          return;
        }
        const type = String(msg.type || '');

        if (type === 'error') {
          const errCode = String(msg.code || '');
          const arMap: Record<string, string> = {
            invalid_code: 'أدخل كود غرفة صحيح (6 أحرف/أرقام).',
            room_not_found: 'لا توجد غرفة بهذا الكود.',
            room_full: 'الغرفة ممتلئة بالفعل (1v1 فقط).',
            server_full: 'الخادم مزدحم حالياً، حاول بعد قليل.',
          };
          const enMap: Record<string, string> = {
            invalid_code: 'Enter a valid 6-character room code.',
            room_not_found: 'No room found with this code.',
            room_full: 'Room is already full (1v1 only).',
            server_full: 'Server is full, try again shortly.',
          };
          setOnlineError((langRef.current === 'ar' ? arMap[errCode] : enMap[errCode]) || errCode);
          setOnlineLobbyStatus('idle');
          return;
        }

        if (type === 'room_created') {
          onlineMyId = String(msg.youId);
          setOnlineRoomCode(String(msg.code));
          setOnlineIsHost(true);
          setOnlineOpponentName(null);
          setOnlineTargetKills(Number(msg.targetKills) || 5);
          setOnlineLobbyStatus('waiting');
          return;
        }

        if (type === 'room_joined') {
          onlineMyId = String(msg.youId);
          setOnlineRoomCode(String(msg.code));
          setOnlineIsHost(false);
          const opp = msg.opponent as { name?: string } | undefined;
          onlineOppName = opp?.name || 'RIVAL';
          setOnlineOpponentName(onlineOppName);
          setOnlineTargetKills(Number(msg.targetKills) || 5);
          setOnlineLobbyStatus('ready');
          return;
        }

        if (type === 'opponent_joined') {
          const opp = msg.opponent as { name?: string } | undefined;
          onlineOppName = opp?.name || 'RIVAL';
          setOnlineOpponentName(onlineOppName);
          setOnlineLobbyStatus('ready');
          return;
        }

        if (type === 'peer_left') {
          oppModel.root.visible = false;
          setOnlineOpponentName(null);
          setOnlineLobbyStatus('waiting');
          setOnlineDead(false);
          onlineMatchDead = false;
          setOnlineError(
            langRef.current === 'ar' ? 'غادر خصمك الغرفة.' : 'Your opponent left the room.'
          );
          if (stateRef.current !== 'MENU') {
            setGameState('MENU');
            stateRef.current = 'MENU';
            document.exitPointerLock?.();
          }
          return;
        }

        if (type === 'match_start') {
          const spawns = (msg.spawns ?? {}) as Record<string, { x: number; z: number; yaw: number }>;
          const playersArr = (msg.players ?? []) as Array<{ id: string; name: string }>;
          const other = playersArr.find((p) => p.id !== onlineMyId);
          if (other) {
            onlineOppName = other.name;
            setOnlineOpponentName(other.name);
          }
          setOnlineTargetKills(Number(msg.targetKills) || 5);
          setOnlineMyKills(0);
          setOnlineOppKills(0);
          setOnlineWinner(null);
          setOnlineDead(false);
          onlineMatchDead = false;
          onlineOppAlive = true;
          onlineOppHp = 100;
          onlineOppDeathTilt = 0;

          resetSession('online_1v1');
          const mySpawn = spawns[onlineMyId];
          if (mySpawn) {
            const sy = terrainHeightAt(mySpawn.x, mySpawn.z) + EYE_HEIGHT;
            playerPos.set(mySpawn.x, sy, mySpawn.z);
            yaw = mySpawn.yaw;
            pitch = 0;
          }
          const oppEntry = Object.entries(spawns).find(([id]) => id !== onlineMyId);
          if (oppEntry) {
            const sp = oppEntry[1];
            const ogy = terrainHeightAt(sp.x, sp.z);
            onlineOppTargetPos.set(sp.x, ogy, sp.z);
            onlineOppCurrentPos.copy(onlineOppTargetPos);
            onlineOppTargetYaw = sp.yaw;
            onlineOppCurrentYaw = sp.yaw;
            oppModel.root.position.copy(onlineOppCurrentPos);
            oppModel.root.rotation.set(0, sp.yaw, 0);
          }
          oppModel.root.visible = true;
          oppModel.labelGroup.visible = true;
          oppModel.contactShadow.visible = true;
          updateOppHpBar(100);

          setGameState('PLAYING');
          stateRef.current = 'PLAYING';
          requestLock();
          return;
        }

        if (type === 'peer_state') {
          const px = Number(msg.x) || 0;
          const pz = Number(msg.z) || 0;
          onlineOppTargetPos.set(px, terrainHeightAt(px, pz), pz);
          onlineOppTargetYaw = Number(msg.yaw) || 0;
          onlineOppAlive = Boolean(msg.alive);
          onlineOppHp = Number(msg.hp) ?? 100;
          updateOppHpBar(onlineOppHp);
          return;
        }

        if (type === 'peer_shoot') {
          const from = new THREE.Vector3(Number(msg.fx), Number(msg.fy), Number(msg.fz));
          const to = new THREE.Vector3(Number(msg.tx), Number(msg.ty), Number(msg.tz));
          const col = Number(msg.color) || 0xf43f5e;
          spawnTracer(from, to, col);
          onlineOppFlashTimer = 0.08;
          const wId = String(msg.weaponId || 'm4a1') as ShooterWeaponId;
          const wSpec = WEAPON_BY_ID[wId] ?? WEAPON_BY_ID.m4a1;
          if (soundRef.current) playGunshot(wSpec.archetype, 0.35, Boolean(wSpec.hasSuppressor));
          return;
        }

        if (type === 'peer_grenade') {
          const startPos = new THREE.Vector3(Number(msg.sx), Number(msg.sy), Number(msg.sz));
          const vel = new THREE.Vector3(Number(msg.vx), Number(msg.vy), Number(msg.vz));
          if (soundRef.current) playGrenadeThrowSound();
          spawnGrenadeMesh(startPos, vel, true);
          return;
        }

        if (type === 'damage_event') {
          const victimId = String(msg.victimId || '');
          const nextHp = Number(msg.hp) ?? 0;
          if (victimId === onlineMyId) {
            playerHp = nextHp;
            setHp(Math.round(playerHp));
            damageFlashTimer = 0.24;
            setDamageFlash(true);
            if (soundRef.current) playPlayerHurtSound();
          } else {
            onlineOppHp = nextHp;
            onlineOppHitFlashTimer = 0.14;
            updateOppHpBar(nextHp);
          }
          return;
        }

        if (type === 'kill_event') {
          const attackerId = String(msg.attackerId || '');
          const victimId = String(msg.victimId || '');
          const scores = (msg.scores ?? {}) as Record<string, number>;
          const myS = scores[onlineMyId] ?? 0;
          const oppEntry = Object.entries(scores).find(([id]) => id !== onlineMyId);
          setOnlineMyKills(myS);
          setOnlineOppKills(oppEntry ? oppEntry[1] : 0);

          const isMeAttacker = attackerId === onlineMyId;
          const isHead = Boolean(msg.headshot);
          const wId = String(msg.weaponId || 'm4a1');
          const wLabel =
            wId === 'frag'
              ? langRef.current === 'ar' ? 'قنبلة' : 'FRAG'
              : WEAPON_BY_ID[wId as ShooterWeaponId]
                ? langRef.current === 'ar'
                  ? WEAPON_BY_ID[wId as ShooterWeaponId].shortAr
                  : WEAPON_BY_ID[wId as ShooterWeaponId].shortEn
                : wId;

          killFeedCounter += 1;
          setKillFeed((prev) =>
            [
              {
                id: killFeedCounter,
                attacker: isMeAttacker ? (langRef.current === 'ar' ? 'أنت' : 'YOU') : onlineOppName,
                attackerColor: isMeAttacker ? 'text-amber-400' : 'text-violet-300',
                victim: victimId === onlineMyId ? (langRef.current === 'ar' ? 'أنت' : 'YOU') : onlineOppName,
                weapon: wLabel,
                headshot: isHead,
              },
              ...prev,
            ].slice(0, 5)
          );

          if (soundRef.current) {
            if (isMeAttacker) playKillSound();
            else playPlayerHurtSound();
          }

          if (victimId === onlineMyId) {
            onlineMatchDead = true;
            setOnlineDead(true);
            firing = false;
            adsActive = false;
            setIsAds(false);
          } else {
            onlineOppAlive = false;
            onlineOppDeathTilt = 0;
            oppModel.labelGroup.visible = false;
            oppModel.contactShadow.visible = false;
          }
          return;
        }

        if (type === 'respawn') {
          const pId = String(msg.playerId || '');
          const rx = Number(msg.x) || 0;
          const rz = Number(msg.z) || 0;
          const rYaw = Number(msg.yaw) || 0;
          if (pId === onlineMyId) {
            playerPos.set(rx, terrainHeightAt(rx, rz) + EYE_HEIGHT, rz);
            yaw = rYaw;
            pitch = 0;
            playerHp = 100;
            setHp(100);
            onlineMatchDead = false;
            setOnlineDead(false);
          } else {
            const ry = terrainHeightAt(rx, rz);
            onlineOppTargetPos.set(rx, ry, rz);
            onlineOppCurrentPos.copy(onlineOppTargetPos);
            onlineOppTargetYaw = rYaw;
            onlineOppCurrentYaw = rYaw;
            onlineOppAlive = true;
            onlineOppHp = 100;
            onlineOppDeathTilt = 0;
            oppModel.root.position.copy(onlineOppCurrentPos);
            oppModel.root.rotation.set(0, rYaw, 0);
            oppModel.labelGroup.visible = true;
            oppModel.contactShadow.visible = true;
            updateOppHpBar(100);
          }
          return;
        }

        if (type === 'match_over') {
          const winnerId = String(msg.winnerId || '');
          const scores = (msg.scores ?? {}) as Record<string, number>;
          setOnlineMyKills(scores[onlineMyId] ?? 0);
          const oppEntry = Object.entries(scores).find(([id]) => id !== onlineMyId);
          setOnlineOppKills(oppEntry ? oppEntry[1] : 0);
          setOnlineWinner(winnerId === onlineMyId ? 'me' : 'opp');
          if (soundRef.current) playLevelUpSound();
          firing = false;
          adsActive = false;
          setIsAds(false);
          onlineMatchDead = false;
          setOnlineDead(false);
          setGameState('VICTORY');
          stateRef.current = 'VICTORY';
          document.exitPointerLock?.();
        }
      };
    };

    actionsRef.current = {
      startPlay: (chosenMode: ShooterMode) => {
        if (chosenMode === 'online_1v1') return;
        resetSession(chosenMode);
        setGameState('PLAYING');
        stateRef.current = 'PLAYING';
        requestLock();
      },
      respawnPlayer: () => {
        resetSession(modeRef.current);
        setGameState('PLAYING');
        stateRef.current = 'PLAYING';
        requestLock();
      },
      selectWeapon: (w: ShooterWeaponId) => {
        selectWeapon(w, false);
        if (armoryOpenRef.current) {
          armoryOpenRef.current = false;
          setArmoryOpen(false);
          requestLock();
        }
      },
      triggerReload,
      triggerSlide,
      toggleAds,
      toggleSniperZoom,
      toggleArmory,
      throwGrenade,
      createOnlineRoom: () => {
        ensureSocket(() => {
          wsSend({
            type: 'create_room',
            name: nicknameRef.current.trim() || (langRef.current === 'ar' ? 'لاعب 1' : 'Player 1'),
          });
        });
      },
      joinOnlineRoom: (code: string) => {
        ensureSocket(() => {
          wsSend({
            type: 'join_room',
            code: code.trim().toUpperCase(),
            name: nicknameRef.current.trim() || (langRef.current === 'ar' ? 'لاعب 2' : 'Player 2'),
          });
        });
      },
      startOnlineMatch: () => {
        wsSend({ type: 'start_match' });
      },
      rematchOnline: () => {
        wsSend({ type: 'rematch' });
      },
      leaveOnlineRoom: () => {
        disconnectSocket();
      },
    };

    let dragLooking = false;
    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === renderer.domElement;
      setPointerLocked(locked);
      if (!locked) {
        firing = false;
        dragLooking = false;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (stateRef.current !== 'PLAYING' || armoryOpenRef.current) return;
      const locked = document.pointerLockElement === renderer.domElement;
      if (!locked && !dragLooking) return;
      const activeSpec = WEAPON_BY_ID[currentWeapon];
      const zoomFactor = adsActive
        ? activeSpec.scopeType === 'sniper'
          ? highZoom
            ? 0.24
            : 0.42
          : activeSpec.scopeType === 'acog'
            ? 0.55
            : 0.72
        : 1;
      const sens = 0.0023 * zoomFactor;
      yaw -= e.movementX * sens;
      pitch = THREE.MathUtils.clamp(pitch - e.movementY * sens, -1.45, 1.45);
    };

    const onMouseDown = (e: MouseEvent) => {
      if (stateRef.current !== 'PLAYING' || armoryOpenRef.current) return;
      if (e.target !== renderer.domElement) return;
      if (document.pointerLockElement !== renderer.domElement) {
        requestLock();
        dragLooking = true;
      }
      if (e.button === 0) {
        firing = true;
        fireShot();
      } else if (e.button === 2) {
        adsActive = true;
        setIsAds(true);
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      dragLooking = false;
      if (e.button === 0) firing = false;
      if (e.button === 2) {
        adsActive = false;
        setIsAds(false);
      }
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onWheel = (e: WheelEvent) => {
      if (stateRef.current !== 'PLAYING' || armoryOpenRef.current || modeRef.current === 'gungame') return;
      const idx = WEAPON_IDS.indexOf(currentWeapon);
      const nextIdx = (idx + (e.deltaY > 0 ? 1 : -1) + WEAPON_IDS.length) % WEAPON_IDS.length;
      selectWeapon(WEAPON_IDS[nextIdx], false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown'
      ) {
        e.preventDefault();
      }
      keys[e.code] = true;
      if (stateRef.current !== 'PLAYING') return;
      if (e.code === 'KeyB') {
        toggleArmory();
        return;
      }
      if (armoryOpenRef.current) {
        if (e.code === 'Escape') toggleArmory();
        return;
      }
      if (e.code === 'Digit1') selectWeapon(DEFAULT_QUICK_SLOTS[0]);
      if (e.code === 'Digit2') selectWeapon(DEFAULT_QUICK_SLOTS[1]);
      if (e.code === 'Digit3') selectWeapon(DEFAULT_QUICK_SLOTS[2]);
      if (e.code === 'Digit4') selectWeapon(DEFAULT_QUICK_SLOTS[3]);
      if (e.code === 'Digit5') selectWeapon(DEFAULT_QUICK_SLOTS[4]);
      if (e.code === 'Digit6') selectWeapon(DEFAULT_QUICK_SLOTS[5]);
      if (e.code === 'KeyE' || e.code === 'Tab') {
        e.preventDefault();
        if (modeRef.current !== 'gungame') {
          const idx = WEAPON_IDS.indexOf(currentWeapon);
          selectWeapon(WEAPON_IDS[(idx + 1) % WEAPON_IDS.length]);
        }
      }
      if (e.code === 'KeyR') triggerReload();
      if (e.code === 'KeyG') {
        e.preventDefault();
        throwGrenade();
      }
      if (e.code === 'KeyQ') toggleAds();
      if (e.code === 'KeyF') toggleSniperZoom();
      if (e.code === 'ControlLeft' || e.code === 'ControlRight') {
        e.preventDefault();
        triggerSlide();
      }
      if (e.code === 'Space' && onGround) {
        playerVel.y = JUMP_SPEED;
        onGround = false;
        if (slideTimer > 0) {
          slideTimer = 0;
          setIsSliding(false);
        }
        e.preventDefault();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const onBlur = () => {
      for (const k of Object.keys(keys)) keys[k] = false;
      firing = false;
    };

    const onResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (fireTimer > 0) fireTimer -= dt;
      if (hitmarkerTimer > 0) {
        hitmarkerTimer -= dt;
        if (hitmarkerTimer <= 0) setHitmarker(null);
      }
      if (damageFlashTimer > 0) {
        damageFlashTimer -= dt;
        if (damageFlashTimer <= 0) setDamageFlash(false);
      }
      if (ggBannerTimer > 0) {
        ggBannerTimer -= dt;
        if (ggBannerTimer <= 0) setGgBanner(null);
      }
      if (healFlashTimer > 0) {
        healFlashTimer -= dt;
        if (healFlashTimer <= 0) setHealFlash(false);
      }

      if (stateRef.current === 'PLAYING') {
        const spec = WEAPON_BY_ID[currentWeapon];

        if (isReloading) {
          reloadTimer -= dt;
          setReloadPct(Math.min(100, Math.round((1 - reloadTimer / (spec.reloadMs / 1000)) * 100)));
          if (reloadTimer <= 0) {
            const bucket = localAmmo[currentWeapon];
            const need = spec.magSize - bucket.mag;
            const taken = Math.min(need, bucket.reserve);
            bucket.mag += taken;
            bucket.reserve -= taken;
            isReloading = false;
            setReloading(false);
            setReloadPct(0);
            syncActiveAmmoUI();
          }
        }

        if (firing && spec.auto && !isReloading && !armoryOpenRef.current && !onlineMatchDead) {
          fireShot();
        }

        if (slideCooldown > 0) {
          slideCooldown = Math.max(0, slideCooldown - dt);
        }
        const pctReady =
          slideCooldown <= 0
            ? 100
            : Math.round((1 - slideCooldown / (SLIDE_DURATION + SLIDE_COOLDOWN)) * 100);
        if (pctReady !== lastSlidePct) {
          lastSlidePct = pctReady;
          setSlideReadyPct(pctReady);
        }

        let moving = false;
        let sprint = false;
        if (!armoryOpenRef.current && !onlineMatchDead) {
          if (slideTimer > 0) {
            slideTimer = Math.max(0, slideTimer - dt);
            // Realistic downhill slide boost!
            const hNow = terrainHeightAt(playerPos.x, playerPos.z);
            const hAhead = terrainHeightAt(playerPos.x + slideDirX * 1.4, playerPos.z + slideDirZ * 1.4);
            const downhillBonus = Math.max(0, (hNow - hAhead) * 6.5);
            const slideSpeed = (16.5 + downhillBonus) * (0.45 + 0.55 * (slideTimer / SLIDE_DURATION));
            playerPos.x += slideDirX * slideSpeed * dt;
            playerPos.z += slideDirZ * slideSpeed * dt;
            moving = true;
            if (slideTimer <= 0) {
              setIsSliding(false);
            }
          } else {
            _forward.set(0, 0, -1).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).normalize();
            _right.set(1, 0, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).normalize();
            _move.set(0, 0, 0);
            if (keys['KeyW'] || keys['ArrowUp']) _move.add(_forward);
            if (keys['KeyS'] || keys['ArrowDown']) _move.sub(_forward);
            if (keys['KeyD'] || keys['ArrowRight']) _move.add(_right);
            if (keys['KeyA'] || keys['ArrowLeft']) _move.sub(_right);

            moving = _move.lengthSq() > 0.01;
            if (moving) _move.normalize();
            sprint = Boolean(keys['ShiftLeft'] || keys['ShiftRight']) && !adsActive;
            const speed = adsActive ? 5.8 : sprint ? 11.4 : 7.6;
            playerPos.x += _move.x * speed * dt;
            playerPos.z += _move.z * speed * dt;
          }
        }

        const targetEye = slideTimer > 0 ? SLIDE_EYE_HEIGHT : EYE_HEIGHT;
        currentEyeHeight = THREE.MathUtils.damp(currentEyeHeight, targetEye, 14, dt);
        const targetRoll = slideTimer > 0 ? -0.075 : 0;
        camRoll = THREE.MathUtils.damp(camRoll, targetRoll, 12, dt);

        const swayX =
          adsActive && spec.scopeType === 'sniper'
            ? Math.sin(now * 0.0014) * 0.0018 * (slideTimer > 0 ? 0.35 : 1)
            : 0;
        const swayY =
          adsActive && spec.scopeType === 'sniper'
            ? Math.cos(now * 0.0021) * 0.0016 * (slideTimer > 0 ? 0.35 : 1)
            : 0;
        if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 1.4);
        const shakeX = screenShake > 0 ? (Math.random() - 0.5) * screenShake * 0.14 : 0;
        const shakeY = screenShake > 0 ? (Math.random() - 0.5) * screenShake * 0.14 : 0;
        _euler.set(pitch + swayY + shakeY, yaw + swayX + shakeX, camRoll, 'YXZ');
        camera.quaternion.setFromEuler(_euler);

        // Smooth terrain-following vertical gravity & hill climbing
        playerVel.y -= GRAVITY * dt;
        playerPos.y += playerVel.y * dt;
        const floorY = getFloorHeightAt(playerPos.x, playerPos.z, playerPos.y - currentEyeHeight);
        if (playerPos.y <= floorY + currentEyeHeight) {
          playerPos.y = floorY + currentEyeHeight;
          playerVel.y = 0;
          onGround = true;
        }
        resolveHorizontalCollision(playerPos, PLAYER_RADIUS, playerPos.y - currentEyeHeight);

        camera.position.copy(playerPos);

        const baseAdsFov = spec.scopeType === 'sniper' && highZoom ? 9.5 : spec.adsFov;
        const targetFov = adsActive
          ? baseAdsFov
          : slideTimer > 0
            ? 84
            : sprint && moving
              ? 81
              : 75;
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 15, dt);
        camera.updateProjectionMatrix();

        const vm = viewModels[currentWeapon];
        const hideForScope =
          adsActive &&
          (spec.scopeType === 'sniper' || spec.scopeType === 'acog' || spec.scopeType === 'holo');
        vm.group.visible = !hideForScope;
        if (moving && onGround && slideTimer <= 0) bobTime += dt * (sprint ? 12.5 : 8.5);
        weaponKick = THREE.MathUtils.damp(weaponKick, 0, 14, dt);
        const bobX = moving && !adsActive && slideTimer <= 0 ? Math.cos(bobTime) * 0.012 : 0;
        const bobY = moving && !adsActive && slideTimer <= 0 ? Math.abs(Math.sin(bobTime)) * 0.014 : 0;
        const reloadOffset = isReloading ? -0.14 : 0;
        const targetVec = adsActive ? vm.adsPos : vm.restPos;
        vm.group.position.x = THREE.MathUtils.damp(vm.group.position.x, targetVec.x + bobX, 16, dt);
        vm.group.position.y = THREE.MathUtils.damp(vm.group.position.y, targetVec.y - bobY + reloadOffset, 16, dt);
        vm.group.position.z = THREE.MathUtils.damp(vm.group.position.z, targetVec.z + weaponKick, 18, dt);
        vm.group.rotation.x = THREE.MathUtils.damp(vm.group.rotation.x, isReloading ? -0.45 : weaponKick * 1.4, 15, dt);
        vm.group.rotation.z = THREE.MathUtils.damp(vm.group.rotation.z, slideTimer > 0 && !adsActive ? 0.28 : 0, 14, dt);

        if (muzzleTimer > 0) {
          muzzleTimer -= dt;
          (vm.muzzleFlash.material as THREE.MeshBasicMaterial).opacity = 0.92;
          vm.muzzleFlash.rotation.z += dt * 45;
          muzzleLight.intensity = 4.2;
        } else {
          (vm.muzzleFlash.material as THREE.MeshBasicMaterial).opacity = 0;
          muzzleLight.intensity = THREE.MathUtils.damp(muzzleLight.intensity, 0, 22, dt);
        }

        // Subtle drifting canyon dust motes
        dustPoints.rotation.y += dt * 0.015;

        // Frag grenade cooldown update
        if (grenadeCooldownTimer > 0) {
          grenadeCooldownTimer = Math.max(0, grenadeCooldownTimer - dt);
          const nextInt = Math.ceil(grenadeCooldownTimer);
          if (nextInt !== lastGrenadeCdInt) {
            lastGrenadeCdInt = nextInt;
            setGrenadeCd(nextInt);
          }
        }

        // Active thrown grenades physics & bounce
        for (let i = grenades.length - 1; i >= 0; i--) {
          const g = grenades[i];
          g.fuse -= dt;
          g.vel.y -= GRAVITY * dt;
          g.pos.addScaledVector(g.vel, dt);
          g.mesh.rotation.x += dt * 9.5;
          g.mesh.rotation.z += dt * 6.5;

          const gy = terrainHeightAt(g.pos.x, g.pos.z) + 0.16;
          if (g.pos.y < gy) {
            g.pos.y = gy;
            g.vel.y = -g.vel.y * 0.42;
            g.vel.x *= 0.72;
            g.vel.z *= 0.72;
          }
          for (const c of colliders) {
            if (
              g.pos.x > c.minX - 0.18 &&
              g.pos.x < c.maxX + 0.18 &&
              g.pos.z > c.minZ - 0.18 &&
              g.pos.z < c.maxZ + 0.18 &&
              g.pos.y < c.maxY + 0.16
            ) {
              if (g.pos.y > c.maxY - 0.35) {
                g.pos.y = c.maxY + 0.16;
                g.vel.y = Math.abs(g.vel.y) * 0.38;
              } else {
                g.vel.x *= -0.5;
                g.vel.z *= -0.5;
              }
            }
          }

          g.mesh.position.copy(g.pos);
          // Blinking warning LED speeds up right before detonation
          const blinkRate = g.fuse < 0.55 ? 28 : 11;
          (g.led.material as THREE.MeshBasicMaterial).color.setHex(
            Math.sin(now * 0.001 * blinkRate) > 0 ? 0xff2222 : 0x330000
          );

          if (g.fuse <= 0) {
            const boomPos = g.pos.clone();
            const isRemote = Boolean(g.isRemote);
            scene.remove(g.mesh);
            grenades.splice(i, 1);
            detonateGrenade(boomPos, isRemote);
          }
        }

        // Explosion VFX animation
        for (let i = explosions.length - 1; i >= 0; i--) {
          const ex = explosions[i];
          ex.age += dt;
          const p = ex.age / ex.maxAge;
          const fbScale = 1 + p * 4.8;
          ex.fireball.scale.setScalar(fbScale);
          (ex.fireball.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.92 * (1 - p));
          ex.ring.scale.setScalar(1 + p * 6.5);
          (ex.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 * (1 - p));
          ex.light.intensity = Math.max(0, 14 * (1 - p * 1.4));
          if (ex.age >= ex.maxAge) {
            scene.remove(ex.group);
            ex.fireball.geometry.dispose();
            (ex.fireball.material as THREE.MeshBasicMaterial).dispose();
            ex.ring.geometry.dispose();
            (ex.ring.material as THREE.MeshBasicMaterial).dispose();
            explosions.splice(i, 1);
          }
        }

        const nextSpread = Math.round(adsActive ? 2 : 5 + (moving ? 6 : 0) + weaponKick * 65);
        if (nextSpread !== lastCrosshair) {
          lastCrosshair = nextSpread;
          setCrosshairSpread(nextSpread);
        }

        // Periodic +20 HP regen every 8 seconds in Standard/Gun Game,
        // random +10 HP Medkit pickup every 10s in HARDCORE,
        // and NO auto-heal / NO bots in ONLINE 1v1!
        if (modeRef.current === 'online_1v1') {
          if (medkitSpawned) {
            medkitSpawned = false;
            medkitGroup.visible = false;
            setMedkitActive(false);
          }
        } else if (modeRef.current !== 'hardcore') {
          if (medkitSpawned) {
            medkitSpawned = false;
            medkitGroup.visible = false;
            setMedkitActive(false);
          }
          if (playerHp < maxPlayerHp) {
            healTimer += dt;
            if (healTimer >= HEAL_INTERVAL_SEC) {
              healTimer -= HEAL_INTERVAL_SEC;
              playerHp = Math.min(maxPlayerHp, playerHp + HEAL_AMOUNT);
              setHp(Math.round(playerHp));
              setLastHealGain(HEAL_AMOUNT);
              healFlashTimer = 1.0;
              setHealFlash(true);
            }
            const nextCountdown = Math.max(1, Math.ceil(HEAL_INTERVAL_SEC - healTimer));
            if (nextCountdown !== lastHealCountdown) {
              lastHealCountdown = nextCountdown;
              setHealCountdown(nextCountdown);
            }
          } else {
            healTimer = 0;
            if (lastHealCountdown !== HEAL_INTERVAL_SEC) {
              lastHealCountdown = HEAL_INTERVAL_SEC;
              setHealCountdown(HEAL_INTERVAL_SEC);
            }
          }
        } else {
          // HARDCORE MODE: spawn glowing Medkit at random spot on map every 10s
          medkitTimer += dt;
          if (medkitTimer >= MEDKIT_SPAWN_INTERVAL_SEC) {
            medkitTimer -= MEDKIT_SPAWN_INTERVAL_SEC;
            let mx = 0;
            let mz = 0;
            for (let attempt = 0; attempt < 40; attempt++) {
              const a = Math.random() * Math.PI * 2;
              const maxR = Math.max(10, arenaRadiusAt(a) - 9);
              const r = 8 + Math.sqrt(Math.random()) * (maxR - 8);
              const [cx, cz] = clampToBasin(Math.cos(a) * r, Math.sin(a) * r, 8);
              if (isClearOfObstacles(cx, cz, 1.8)) {
                mx = cx;
                mz = cz;
                break;
              }
            }
            medkitPos.set(mx, terrainHeightAt(mx, mz) + 0.55, mz);
            medkitGroup.position.copy(medkitPos);
            medkitGroup.visible = true;
            medkitSpawned = true;
            setMedkitActive(true);
          }
          const nextMedCd = Math.max(1, Math.ceil(MEDKIT_SPAWN_INTERVAL_SEC - medkitTimer));
          if (nextMedCd !== lastMedkitCountdown) {
            lastMedkitCountdown = nextMedCd;
            setMedkitCountdown(nextMedCd);
          }
          if (medkitSpawned) {
            medkitGroup.rotation.y += dt * 1.9;
            medkitGroup.position.y = medkitPos.y + Math.sin(now * 0.004) * 0.16;
            const dMed = Math.hypot(playerPos.x - medkitPos.x, playerPos.z - medkitPos.z);
            if (dMed < 2.35 && playerHp < maxPlayerHp) {
              playerHp = Math.min(maxPlayerHp, playerHp + MEDKIT_HEAL_AMOUNT);
              setHp(Math.round(playerHp));
              setLastHealGain(MEDKIT_HEAL_AMOUNT);
              healFlashTimer = 1.1;
              setHealFlash(true);
              medkitSpawned = false;
              medkitGroup.visible = false;
              setMedkitActive(false);
              if (soundRef.current) playLevelUpSound();
            }
          }
        }

        // Online 1v1 mode: smooth remote opponent sync + NO bots!
        if (modeRef.current === 'online_1v1') {
          onlineStateSendAcc += dt;
          if (onlineStateSendAcc >= 0.04) {
            onlineStateSendAcc = 0;
            wsSend({
              type: 'state',
              x: playerPos.x,
              y: playerPos.y,
              z: playerPos.z,
              yaw,
              pitch,
              weaponId: currentWeapon,
              sliding: slideTimer > 0,
            });
          }

          const moveDx = onlineOppTargetPos.x - onlineOppCurrentPos.x;
          const moveDz = onlineOppTargetPos.z - onlineOppCurrentPos.z;
          const moveDist = Math.hypot(moveDx, moveDz);
          onlineOppCurrentPos.lerp(onlineOppTargetPos, Math.min(1, dt * 16));
          const diffYaw = Math.atan2(
            Math.sin(onlineOppTargetYaw - onlineOppCurrentYaw),
            Math.cos(onlineOppTargetYaw - onlineOppCurrentYaw)
          );
          onlineOppCurrentYaw += diffYaw * Math.min(1, dt * 16);

          oppModel.root.position.copy(onlineOppCurrentPos);
          oppModel.root.rotation.y = onlineOppCurrentYaw;
          if (!onlineOppAlive) {
            onlineOppDeathTilt = THREE.MathUtils.damp(onlineOppDeathTilt, Math.PI / 2, 7, dt);
            oppModel.root.rotation.x = onlineOppDeathTilt;
          } else {
            oppModel.root.rotation.x = 0;
            if (moveDist > 0.08) {
              onlineOppWalkPhase += dt * 8.5;
              const sw = Math.sin(onlineOppWalkPhase) * 0.44;
              oppModel.leftLeg.rotation.x = sw;
              oppModel.rightLeg.rotation.x = -sw;
            } else {
              oppModel.leftLeg.rotation.x = THREE.MathUtils.damp(oppModel.leftLeg.rotation.x, 0, 12, dt);
              oppModel.rightLeg.rotation.x = THREE.MathUtils.damp(oppModel.rightLeg.rotation.x, 0, 12, dt);
            }
          }

          if (onlineOppHitFlashTimer > 0) {
            onlineOppHitFlashTimer -= dt;
            const bMat = oppModel.bodyMesh.material as THREE.MeshStandardMaterial;
            bMat.emissive.setHex(onlineOppHitFlashTimer > 0 ? 0xffffff : 0x000000);
            bMat.emissiveIntensity = onlineOppHitFlashTimer > 0 ? 0.55 : 0;
          }
          if (onlineOppFlashTimer > 0) {
            onlineOppFlashTimer -= dt;
            (oppModel.muzzleFlash.material as THREE.MeshBasicMaterial).opacity = 0.9;
          } else {
            (oppModel.muzzleFlash.material as THREE.MeshBasicMaterial).opacity = 0;
          }
          oppModel.labelGroup.lookAt(camera.position);
        }

        // Rival-team (Alpha vs Bravo) weapon-holding NPC soldiers (DISABLED in Online 1v1!)
        const isHc = modeRef.current === 'hardcore';
        const sightRange = isHc ? 62 : 52;
        for (const npc of modeRef.current === 'online_1v1' ? [] : npcs) {
          if (!npc.alive) {
            npc.respawnTimer -= dt;
            npc.deathTilt = THREE.MathUtils.damp(npc.deathTilt, Math.PI / 2, 7, dt);
            npc.model.root.rotation.x = npc.deathTilt;
            if (npc.respawnTimer <= 0) {
              const sp = pickSpawn(playerPos.x, playerPos.z, npc.id);
              npc.pos.copy(sp);
              npc.hp = npc.maxHp;
              npc.alive = true;
              npc.deathTilt = 0;
              npc.patrolTarget.copy(pickPatrol(npc.id));
              npc.fireCooldown = 0.9 + Math.random();
              npc.model.root.position.copy(sp);
              npc.model.root.rotation.x = 0;
              npc.model.labelGroup.visible = true;
              npc.model.contactShadow.visible = true;
              npc.model.hpBarFill.scale.x = 1;
              npc.model.hpBarFill.position.x = 0;
              (npc.model.hpBarFill.material as THREE.MeshBasicMaterial).color.setHex(0x22c55e);
            }
            continue;
          }

          if (npc.hitFlashTimer > 0) {
            npc.hitFlashTimer -= dt;
            const bMat = npc.model.bodyMesh.material as THREE.MeshStandardMaterial;
            bMat.emissive.setHex(npc.hitFlashTimer > 0 ? 0xffffff : 0x000000);
            bMat.emissiveIntensity = npc.hitFlashTimer > 0 ? 0.5 : 0;
          }

          const npcGroundY = terrainHeightAt(npc.pos.x, npc.pos.z);
          _npcEye.set(npc.pos.x, npcGroundY + 1.65, npc.pos.z);

          // Select closest visible hostile: either the player OR a rival-team soldier
          let bestDist = sightRange;
          let targetType: 'none' | 'player' | 'npc' = 'none';
          let targetNpc: NpcEntity | null = null;

          // Candidate 1: Player
          const distToPlayer = Math.hypot(playerPos.x - npc.pos.x, playerPos.z - npc.pos.z);
          if (distToPlayer < bestDist) {
            _dir.copy(playerPos).sub(_npcEye).normalize();
            _raycaster.set(_npcEye, _dir);
            _raycaster.far = distToPlayer;
            if (_raycaster.intersectObjects(occluders, false).length === 0) {
              bestDist = distToPlayer;
              targetType = 'player';
              _targetPos.copy(playerPos);
            }
          }

          // Candidate 2: Closest visible rival NPC (alpha vs bravo)
          for (const other of npcs) {
            if (!other.alive || other.id === npc.id || other.team === npc.team) continue;
            const d = Math.hypot(other.pos.x - npc.pos.x, other.pos.z - npc.pos.z);
            if (d >= bestDist) continue;
            const otherEyeY = terrainHeightAt(other.pos.x, other.pos.z) + 1.5;
            _dir.set(other.pos.x - _npcEye.x, otherEyeY - _npcEye.y, other.pos.z - _npcEye.z).normalize();
            _raycaster.set(_npcEye, _dir);
            _raycaster.far = d;
            if (_raycaster.intersectObjects(occluders, false).length === 0) {
              bestDist = d;
              targetType = 'npc';
              targetNpc = other;
              _targetPos.set(other.pos.x, otherEyeY, other.pos.z);
            }
          }

          if (targetType !== 'none') {
            _toNpc.set(_targetPos.x - npc.pos.x, 0, _targetPos.z - npc.pos.z);
            const lookYaw = Math.atan2(-_toNpc.x, -_toNpc.z);
            npc.model.root.rotation.y = lookYaw;

            const strafeDir = Math.sin(now * 0.001 + npc.id * 2.1) > 0 ? 1 : -1;
            _right.set(Math.cos(lookYaw), 0, -Math.sin(lookYaw));
            npc.pos.addScaledVector(_right, strafeDir * (isHc ? 3.0 : 2.3) * dt);
            if (bestDist > 18) {
              npc.pos.addScaledVector(_toNpc.normalize(), (isHc ? 4.0 : 3.2) * dt);
            } else if (bestDist < 7) {
              npc.pos.addScaledVector(_toNpc.normalize(), -2.0 * dt);
            }

            npc.fireCooldown -= dt;
            if (npc.fireCooldown <= 0) {
              const cdBase =
                npc.weapon.archetype === 'sniper'
                  ? 1.9
                  : npc.weapon.archetype === 'shotgun'
                    ? 1.4
                    : npc.weapon.archetype === 'smg'
                      ? 0.65
                      : 0.95;
              npc.fireCooldown = (cdBase + Math.random() * 0.85) * (isHc ? 0.72 : 1);
              npc.flashTimer = 0.07;

              const tracerColor =
                npc.weapon.archetype === 'sniper'
                  ? 0xfacc15
                  : npc.team === 'alpha'
                    ? 0x38bdf8
                    : 0xfb923c;

              const missSpread = Math.min(3.2, bestDist * (isHc ? 0.05 : 0.08));
              _shotTarget.set(
                _targetPos.x + (Math.random() - 0.5) * missSpread,
                _targetPos.y + (Math.random() - 0.5) * missSpread * 0.5,
                _targetPos.z + (Math.random() - 0.5) * missSpread
              );
              spawnTracer(_npcEye, _shotTarget, tracerColor);

              const arch = npc.weapon.archetype;
              const baseDmg =
                arch === 'sniper'
                  ? 36
                  : arch === 'shotgun'
                    ? bestDist < 14
                      ? 26
                      : 14
                    : arch === 'dmr'
                      ? 24
                      : arch === 'rifle' || arch === 'lmg'
                        ? 16
                        : 13;

              if (targetType === 'player') {
                if (soundRef.current) {
                  playGunshot(npc.weapon.archetype, 0.22, Boolean(npc.weapon.hasSuppressor));
                }
                const baseChance = bestDist < 16 ? 0.58 : bestDist < 34 ? 0.4 : 0.24;
                const hitChance = baseChance * (isHc ? 1.32 : 1) * (slideTimer > 0 ? 0.6 : 1);
                if (Math.random() < hitChance) {
                  const dmg = baseDmg * (isHc ? 1.5 : 1);
                  playerHp = Math.max(0, playerHp - Math.round(dmg));
                  damageFlashTimer = 0.24;
                  setDamageFlash(true);
                  setHp(Math.round(playerHp));
                  if (soundRef.current) playPlayerHurtSound();
                  if (playerHp <= 0) {
                    setGameState('DEAD');
                    stateRef.current = 'DEAD';
                    firing = false;
                    adsActive = false;
                    setIsAds(false);
                    document.exitPointerLock?.();
                  }
                }
              } else if (targetNpc && targetNpc.alive) {
                if (soundRef.current && distToPlayer < 45) {
                  playGunshot(npc.weapon.archetype, 0.11, Boolean(npc.weapon.hasSuppressor));
                }
                const botHitChance = bestDist < 18 ? 0.52 : bestDist < 36 ? 0.36 : 0.22;
                if (Math.random() < botHitChance) {
                  targetNpc.hp -= Math.round(baseDmg * 1.15);
                  targetNpc.hitFlashTimer = 0.12;
                  const ratio = Math.max(0, targetNpc.hp / targetNpc.maxHp);
                  targetNpc.model.hpBarFill.scale.x = Math.max(0.01, ratio);
                  targetNpc.model.hpBarFill.position.x = -(1 - ratio) * 0.43;
                  const barMat = targetNpc.model.hpBarFill.material as THREE.MeshBasicMaterial;
                  barMat.color.setHex(ratio > 0.55 ? 0x22c55e : ratio > 0.25 ? 0xf59e0b : 0xef4444);

                  if (targetNpc.hp <= 0) {
                    targetNpc.alive = false;
                    targetNpc.respawnTimer = 3.0;
                    targetNpc.deathTilt = 0;
                    targetNpc.model.labelGroup.visible = false;
                    targetNpc.model.contactShadow.visible = false;
                    killFeedCounter += 1;
                    const botFeed: KillFeedItem = {
                      id: killFeedCounter,
                      attacker: npc.name,
                      attackerColor: npc.team === 'alpha' ? 'text-sky-400' : 'text-orange-400',
                      victim: targetNpc.name,
                      weapon: langRef.current === 'ar' ? npc.weapon.shortAr : npc.weapon.shortEn,
                      headshot: false,
                    };
                    setKillFeed((prev) => [botFeed, ...prev].slice(0, 5));
                  }
                }
              }
            }
          } else {
            _move.copy(npc.patrolTarget).sub(npc.pos);
            _move.y = 0;
            if (_move.length() < 2.6) {
              npc.patrolTarget.copy(pickPatrol(npc.id));
            } else {
              _move.normalize();
              npc.pos.addScaledVector(_move, (isHc ? 5.0 : 4.3) * dt);
              npc.model.root.rotation.y = Math.atan2(-_move.x, -_move.z);
            }
          }

          // Anti-clump soldier separation steering so enemies stay spread across the map
          for (const other of npcs) {
            if (!other.alive || other.id === npc.id) continue;
            const dx = npc.pos.x - other.pos.x;
            const dz = npc.pos.z - other.pos.z;
            const dSq = dx * dx + dz * dz;
            if (dSq > 0.001 && dSq < 64) {
              const d = Math.sqrt(dSq);
              const push = ((8 - d) / 8) * 3.8 * dt;
              npc.pos.x += (dx / d) * push;
              npc.pos.z += (dz / d) * push;
            }
          }

          const ny = terrainHeightAt(npc.pos.x, npc.pos.z);
          resolveHorizontalCollision(npc.pos, 0.56, ny);
          npc.pos.y = ny;
          npc.model.root.position.set(npc.pos.x, ny, npc.pos.z);

          npc.walkPhase += dt * 7.2;
          const swing = Math.sin(npc.walkPhase) * 0.42;
          npc.model.leftLeg.rotation.x = swing;
          npc.model.rightLeg.rotation.x = -swing;

          if (npc.flashTimer > 0) {
            npc.flashTimer -= dt;
            (npc.model.muzzleFlash.material as THREE.MeshBasicMaterial).opacity = 0.88;
          } else {
            (npc.model.muzzleFlash.material as THREE.MeshBasicMaterial).opacity = 0;
          }

          npc.model.labelGroup.lookAt(camera.position);
        }
      } else if (stateRef.current === 'MENU') {
        const t = now * 0.00014;
        const cx = Math.sin(t) * 44;
        const cz = Math.cos(t) * 44;
        camera.position.set(cx, terrainHeightAt(cx, cz) + 14.5, cz);
        camera.lookAt(0, 2.2, 0);
      }

      for (let i = tracers.length - 1; i >= 0; i--) {
        const tr = tracers[i];
        tr.life -= dt;
        const mat = tr.line.material as THREE.LineBasicMaterial;
        mat.opacity = Math.max(0, tr.life / tr.maxLife);
        if (tr.life <= 0) {
          scene.remove(tr.line);
          tr.line.geometry.dispose();
          mat.dispose();
          tracers.splice(i, 1);
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (ws) {
        try {
          ws.send(JSON.stringify({ type: 'leave_room' }));
          ws.close();
        } catch {
          // ignore
        }
        ws = null;
      }
      document.exitPointerLock?.();
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      textures.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleExit = useCallback(() => {
    actionsRef.current.leaveOnlineRoom();
    document.exitPointerLock?.();
    onExit();
  }, [onExit]);

  const activeSpec = WEAPON_BY_ID[activeWeapon];
  const activeAmmo = ammo[activeWeapon];
  const isHardcore = mode === 'hardcore';
  const isGunGame = mode === 'gungame';
  const isOnline1v1 = mode === 'online_1v1';
  const showSniperScope = gameState === 'PLAYING' && isAds && activeSpec.scopeType === 'sniper';
  const showAcogScope = gameState === 'PLAYING' && isAds && activeSpec.scopeType === 'acog';
  const showHoloScope = gameState === 'PLAYING' && isAds && activeSpec.scopeType === 'holo';

  return (
    <div className="relative h-screen w-full overflow-hidden bg-slate-950 select-none">
      {/* Isolated WebGL mount */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Speed vignette flash while sliding */}
      {isSliding && gameState === 'PLAYING' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 bg-[radial-gradient(circle_at_center,transparent_58%,rgba(14,165,233,0.18)_100%)]"
        />
      )}

      {/* Heal green edge pulse flash */}
      {healFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-20 border-[10px] border-emerald-400/50 bg-emerald-400/10"
        />
      )}

      {/* Damage red edge flash */}
      {damageFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-20 border-[14px] border-rose-600/65 bg-rose-600/12"
        />
      )}

      {/* Gun Game Upgrade Banner */}
      {ggBanner && gameState === 'PLAYING' && (
        <div className="pointer-events-none fixed left-1/2 top-24 z-30 -translate-x-1/2 rounded-xl border border-amber-400/60 bg-slate-950/92 px-5 py-2.5 text-center text-white shadow-xl">
          <p className="text-[11px] font-semibold text-amber-400">
            {isAr ? `ترقية السلاح! (${ggTier} / 25)` : `WEAPON UPGRADE! (${ggTier} / 25)`}
          </p>
          <p className="font-display text-lg font-bold">{ggBanner}</p>
        </div>
      )}

      {/* Crystal-Clear Transparent Sniper Scope Overlay (100% clear glass center!) */}
      {showSniperScope && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="relative h-full w-full">
            <div
              style={{ width: 'min(70vw, 600px)', height: 'min(70vw, 600px)' }}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-zinc-900/70 shadow-[0_0_0_1px_rgba(255,255,255,0.22)]"
            />
            <svg
              viewBox="0 0 600 600"
              className="absolute left-1/2 top-1/2 h-[min(70vw,600px)] w-[min(70vw,600px)] -translate-x-1/2 -translate-y-1/2"
              aria-hidden="true"
            >
              <line x1="0" y1="300" x2="210" y2="300" stroke="rgba(15,23,42,0.85)" strokeWidth="2" />
              <line x1="390" y1="300" x2="600" y2="300" stroke="rgba(15,23,42,0.85)" strokeWidth="2" />
              <line x1="300" y1="0" x2="300" y2="210" stroke="rgba(15,23,42,0.85)" strokeWidth="2" />
              <line x1="300" y1="390" x2="300" y2="600" stroke="rgba(15,23,42,0.85)" strokeWidth="2" />
              <line x1="210" y1="300" x2="390" y2="300" stroke="rgba(255,255,255,0.82)" strokeWidth="0.9" />
              <line x1="300" y1="210" x2="300" y2="390" stroke="rgba(255,255,255,0.82)" strokeWidth="0.9" />
              {[-90, -60, -30, 30, 60, 90].map((off) => (
                <g key={off}>
                  <circle cx={300 + off} cy={300} r={1.8} fill="rgba(255,255,255,0.85)" />
                  <circle cx={300} cy={300 + off} r={1.8} fill="rgba(255,255,255,0.85)" />
                </g>
              ))}
              <circle cx="300" cy="300" r="3" fill="#ef4444" />
            </svg>
            <div className="pointer-events-auto absolute left-1/2 top-[calc(50%+min(28vw,220px))] -translate-x-1/2 flex items-center gap-2 rounded-md border border-emerald-400/50 bg-slate-950/65 px-3 py-1 font-mono text-xs font-bold text-emerald-300">
              <span>{sniperZoomHigh ? '8x' : '4x'}</span>
              <span className="text-slate-400">|</span>
              <button
                type="button"
                onClick={() => actionsRef.current.toggleSniperZoom()}
                className="text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                {isAr ? 'زوم [F]' : 'ZOOM [F]'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Crystal-Clear Transparent ACOG 2.5x Scope Overlay */}
      {showAcogScope && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="relative h-full w-full">
            <div
              style={{ width: 'min(52vw, 420px)', height: 'min(52vw, 420px)' }}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-zinc-900/65 shadow-[0_0_0_1px_rgba(255,255,255,0.2)]"
            />
            <svg
              viewBox="0 0 400 400"
              className="absolute left-1/2 top-1/2 h-[min(52vw,420px)] w-[min(52vw,420px)] -translate-x-1/2 -translate-y-1/2"
              aria-hidden="true"
            >
              <line x1="200" y1="208" x2="200" y2="330" stroke="rgba(255,255,255,0.82)" strokeWidth="1.2" />
              <line x1="120" y1="200" x2="180" y2="200" stroke="rgba(255,255,255,0.82)" strokeWidth="1.2" />
              <line x1="220" y1="200" x2="280" y2="200" stroke="rgba(255,255,255,0.82)" strokeWidth="1.2" />
              <polyline points="191,208 200,196 209,208" fill="none" stroke="rgba(239,68,68,0.95)" strokeWidth="2.4" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      )}

      {/* Crystal-Clear Open Holographic Red-Dot Sight (zero glass blur!) */}
      {showHoloScope && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div className="relative h-14 w-14 rounded-full border-[1.5px] border-rose-400/80 shadow-[0_0_8px_rgba(244,63,94,0.45)]">
            <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.9)]" />
          </div>
        </div>
      )}

      {/* Hipfire Crosshair (hidden in Hardcore mode for realism!) */}
      {gameState === 'PLAYING' && !isHardcore && !showSniperScope && !showAcogScope && !showHoloScope && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div className="relative h-10 w-10">
            <span className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow" />
            <span style={{ transform: `translate(-50%, calc(-100% - ${crosshairSpread}px))` }} className="absolute left-1/2 top-1/2 h-2.5 w-0.5 bg-white shadow" />
            <span style={{ transform: `translate(-50%, ${crosshairSpread}px)` }} className="absolute left-1/2 top-1/2 h-2.5 w-0.5 bg-white shadow" />
            <span style={{ transform: `translate(calc(-100% - ${crosshairSpread}px), -50%)` }} className="absolute left-1/2 top-1/2 h-0.5 w-2.5 bg-white shadow" />
            <span style={{ transform: `translate(${crosshairSpread}px, -50%)` }} className="absolute left-1/2 top-1/2 h-0.5 w-2.5 bg-white shadow" />
          </div>
        </div>
      )}

      {/* Universal Hitmarker X */}
      {gameState === 'PLAYING' && hitmarker && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <Crosshair
            className={`h-8 w-8 rotate-45 ${hitmarker === 'head' ? 'text-amber-400' : 'text-white'}`}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Minimal Top HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-4 p-4">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={handleExit}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-slate-950/85 px-3.5 text-sm font-semibold text-white hover:bg-slate-900 cursor-pointer"
          >
            <BackArrow className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'خروج' : 'Exit'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? (isAr ? 'كتم الصوت' : 'Mute') : (isAr ? 'تفعيل الصوت' : 'Unmute')}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-slate-950/85 text-white hover:bg-slate-900 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
          </button>
          <span
            className={`rounded-lg border px-2.5 py-2 text-[11px] font-bold ${
              isOnline1v1
                ? 'border-violet-400/60 bg-violet-950/90 text-violet-200'
                : isHardcore
                  ? 'border-rose-500/50 bg-rose-950/90 text-rose-300'
                  : isGunGame
                    ? 'border-amber-400/50 bg-amber-950/90 text-amber-300'
                    : 'border-white/15 bg-slate-950/85 text-slate-200'
            }`}
          >
            {isOnline1v1
              ? isAr ? `1v1 أونلاين (${onlineRoomCode ?? ''})` : `1v1 ONLINE (${onlineRoomCode ?? ''})`
              : isHardcore
                ? isAr ? 'هارد كور' : 'HARDCORE'
                : isGunGame
                  ? isAr ? `سباق ${ggTier}/25` : `GUN GAME ${ggTier}/25`
                  : isAr ? 'عادي' : 'STANDARD'}
          </span>
        </div>

        {/* Scoreboard */}
        {isOnline1v1 ? (
          <div className="flex items-center gap-4 rounded-lg border border-violet-400/40 bg-slate-950/90 px-5 py-2 text-xs text-slate-200 tabular-nums">
            <div>
              <span className="text-amber-300 font-bold">{nickname || (isAr ? 'أنت' : 'YOU')}: </span>
              <span className="font-mono text-lg font-black text-amber-400">{onlineMyKills}</span>
            </div>
            <span className="text-slate-500 font-bold">—</span>
            <div>
              <span className="font-mono text-lg font-black text-violet-300">{onlineOppKills}</span>
              <span className="text-violet-300 font-bold"> :{onlineOpponentName || (isAr ? 'الخصم' : 'OPP')}</span>
            </div>
            <span className="hidden rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-300 sm:inline">
              {isAr ? `الهدف ${onlineTargetKills}` : `FT${onlineTargetKills}`}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-5 rounded-lg border border-white/15 bg-slate-950/85 px-5 py-2 text-xs text-slate-200 tabular-nums">
            <div>
              <span className="text-slate-400">{isAr ? 'قتلات: ' : 'Kills: '}</span>
              <span className="font-mono text-base font-bold text-amber-400">{kills}</span>
            </div>
            <div>
              <span className="text-slate-400">{isAr ? 'رأس: ' : 'HS: '}</span>
              <span className="font-mono text-base font-bold text-white">{headshots}</span>
            </div>
            <div>
              <span className="text-slate-400">{isAr ? 'أفضل: ' : 'Best: '}</span>
              <span className="font-mono text-base font-bold text-emerald-400">{bestKills}</span>
            </div>
          </div>
        )}

        {/* Compact Killfeed */}
        <div className="hidden w-60 flex-col items-end gap-1.5 sm:flex">
          {killFeed.map((item) => (
            <div
              key={item.id}
              className="rounded-md border border-white/10 bg-slate-950/80 px-2.5 py-1 text-[11px] font-medium text-white"
            >
              <span className={item.attackerColor}>{item.attacker}</span>
              <span className="mx-1.5 text-slate-400">[{item.weapon}]</span>
              {item.headshot && <span className="me-1 text-rose-400">HS</span>}
              <span className="font-bold">{item.victim}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom HUD */}
      {gameState === 'PLAYING' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-wrap items-end justify-between gap-3 p-4">
          {/* Health + Slide / Scope / 25-Weapon Armory Buttons */}
          <div className="pointer-events-auto flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => actionsRef.current.triggerSlide()}
                disabled={slideReadyPct < 100 && !isSliding}
                className={`relative inline-flex h-11 items-center gap-2 overflow-hidden rounded-xl border px-3.5 text-xs font-bold transition-colors cursor-pointer ${
                  isSliding
                    ? 'border-sky-400 bg-sky-500 text-slate-950'
                    : slideReadyPct >= 100
                      ? 'border-sky-400/60 bg-slate-950/90 text-sky-300 hover:bg-sky-500 hover:text-slate-950'
                      : 'border-white/10 bg-slate-950/75 text-slate-400'
                }`}
              >
                <Wind className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'زحلقة' : 'SLIDE'}</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">Ctrl</span>
                <span style={{ width: `${slideReadyPct}%` }} className="absolute bottom-0 left-0 h-1 bg-sky-400" />
              </button>

              <button
                type="button"
                onClick={() => actionsRef.current.toggleAds()}
                className={`inline-flex h-11 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition-colors cursor-pointer ${
                  isAds
                    ? 'border-amber-400 bg-amber-500 text-slate-950'
                    : 'border-white/15 bg-slate-950/90 text-white hover:bg-slate-900'
                }`}
              >
                <Crosshair className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'سكوب' : 'SCOPE'}</span>
                <span className="rounded bg-white/10 px-1 py-0.5 font-mono text-[10px]">Q</span>
              </button>

              <button
                type="button"
                onClick={() => actionsRef.current.throwGrenade()}
                disabled={grenadeCd > 0}
                className={`relative inline-flex h-11 items-center gap-1.5 overflow-hidden rounded-xl border px-3.5 text-xs font-bold transition-colors cursor-pointer ${
                  grenadeCd === 0
                    ? 'border-orange-400/70 bg-slate-950/90 text-orange-300 hover:bg-orange-500 hover:text-slate-950'
                    : 'border-white/10 bg-slate-950/75 text-slate-400'
                }`}
              >
                <Flame className="h-4 w-4" aria-hidden="true" />
                <span>{grenadeCd > 0 ? `${grenadeCd}s` : isAr ? 'قنبلة' : 'FRAG'}</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">G</span>
                <span
                  style={{ width: `${Math.round(((GRENADE_COOLDOWN_SEC - grenadeCd) / GRENADE_COOLDOWN_SEC) * 100)}%` }}
                  className="absolute bottom-0 left-0 h-1 bg-orange-400"
                />
              </button>

              {!isGunGame && (
                <button
                  type="button"
                  onClick={() => actionsRef.current.toggleArmory()}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/90 px-3.5 text-xs font-bold text-amber-300 hover:bg-slate-900 cursor-pointer"
                >
                  <Grid2x2 className="h-4 w-4" aria-hidden="true" />
                  <span>{isAr ? '25 سلاح' : '25 Guns'}</span>
                  <span className="rounded bg-white/10 px-1 py-0.5 font-mono text-[10px]">B</span>
                </button>
              )}
            </div>

            <div
              className={`w-60 rounded-xl border p-3 text-white transition-colors ${
                healFlash
                  ? 'border-emerald-400 bg-emerald-950/85'
                  : 'border-white/15 bg-slate-950/85'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <Shield className={`h-3.5 w-3.5 ${isHardcore ? 'text-rose-400' : 'text-emerald-400'}`} aria-hidden="true" />
                  {isAr ? (isHardcore ? 'صحة (ميدكت +10)' : 'الصحة') : isHardcore ? 'HP (Medkit +10)' : 'HP'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  {healFlash && (
                    <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                      +{lastHealGain}
                    </span>
                  )}
                  <span className="font-mono text-base tabular-nums">{hp}</span>
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  style={{ width: `${Math.min(100, Math.round(hp))}%` }}
                  className={`h-full transition-all duration-150 ${
                    hp > 35 ? (isHardcore ? 'bg-amber-500' : 'bg-emerald-500') : 'bg-rose-500'
                  }`}
                />
              </div>
              {!isHardcore && hp < 100 && (
                <p className="mt-1.5 text-[10px] font-medium text-emerald-300/90">
                  {isAr
                    ? `+${HEAL_AMOUNT} خلال ${healCountdown}ث`
                    : `+${HEAL_AMOUNT} in ${healCountdown}s`}
                </p>
              )}
              {isHardcore && (
                <p
                  className={`mt-1.5 text-[10px] font-semibold ${
                    medkitActive ? 'text-emerald-300 animate-pulse' : 'text-amber-300/85'
                  }`}
                >
                  {medkitActive
                    ? isAr
                      ? '✚ ميدكت (+10) موجود الآن بالخريطة!'
                      : '✚ Medkit (+10) active on map!'
                    : isAr
                      ? `ميدكت (+10) خلال ${medkitCountdown}ث`
                      : `Medkit (+10) in ${medkitCountdown}s`}
                </p>
              )}
            </div>
          </div>

          {/* Ammo & Quick Slots / Gun Game Progress */}
          <div className="pointer-events-auto flex flex-col items-end gap-2">
            <div className="rounded-xl border border-white/15 bg-slate-950/85 px-4 py-2.5 text-end text-white">
              <p className="text-xs font-semibold text-amber-400">
                #{activeSpec.tier} · {isAr ? activeSpec.nameAr : activeSpec.nameEn}
              </p>
              <p className="font-mono text-2xl font-bold leading-tight tabular-nums" dir="ltr">
                {activeAmmo.mag} <span className="text-sm text-slate-400">/ {activeAmmo.reserve}</span>
              </p>
              {reloading && (
                <div className="mt-1.5 h-1.5 w-36 overflow-hidden rounded-full bg-white/15">
                  <div style={{ width: `${reloadPct}%` }} className="h-full bg-amber-400" />
                </div>
              )}
            </div>

            {isGunGame ? (
              <div className="rounded-lg border border-amber-400/40 bg-slate-950/85 px-3 py-1.5 text-[11px] font-bold text-amber-300">
                {ggTier < 25
                  ? isAr
                    ? `القادم: #${ggTier + 1} ${WEAPONS_25[ggTier].shortAr}`
                    : `Next: #${ggTier + 1} ${WEAPONS_25[ggTier].shortEn}`
                  : isAr
                    ? 'السلاح الأخير! اقتل للفوز'
                    : 'Final Weapon! Kill to Win'}
              </div>
            ) : (
              <div className="flex flex-wrap justify-end gap-1.5">
                {DEFAULT_QUICK_SLOTS.map((wId, idx) => {
                  const selected = activeWeapon === wId;
                  const wSpec = WEAPON_BY_ID[wId];
                  return (
                    <button
                      key={wId}
                      type="button"
                      onClick={() => actionsRef.current.selectWeapon(wId)}
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'border-amber-400 bg-amber-500 text-slate-950'
                          : 'border-white/15 bg-slate-950/85 text-slate-200 hover:bg-slate-900'
                      }`}
                    >
                      <span className="me-1 font-mono opacity-80">{idx + 1}</span>
                      <span>{isAr ? wSpec.shortAr : wSpec.shortEn}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full 25-Weapon Armory Selector Drawer (B key or button) */}
      {gameState === 'PLAYING' && armoryOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="max-h-[82vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/15 bg-slate-900 p-5 text-white shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-amber-400">
                  {isAr ? 'مخزن الأسلحة (25 سلاح)' : 'Armory — 25 Weapons'}
                </h2>
                <p className="text-xs text-slate-400">
                  {isAr ? 'اختر أي سلاح للقتال به فوراً' : 'Select any weapon to equip immediately'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => actionsRef.current.toggleArmory()}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 cursor-pointer"
                aria-label={isAr ? 'إغلاق' : 'Close'}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
              {WEAPONS_25.map((w) => {
                const selected = activeWeapon === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => actionsRef.current.selectWeapon(w.id)}
                    className={`rounded-xl border p-2.5 text-start transition-colors cursor-pointer ${
                      selected
                        ? 'border-amber-400 bg-amber-500 text-slate-950'
                        : 'border-white/10 bg-slate-950/75 text-white hover:border-amber-400/60'
                    }`}
                  >
                    <p className={`font-mono text-[10px] font-bold ${selected ? 'text-slate-900' : 'text-amber-400'}`}>
                      #{w.tier} · {w.archetype.toUpperCase()}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs font-bold">
                      {isAr ? w.nameAr : w.nameEn}
                    </p>
                    <p className={`mt-1 font-mono text-[10px] ${selected ? 'text-slate-800' : 'text-slate-400'}`}>
                      DMG {w.damage} · {w.magSize}rd
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Subtle Pointer Unlock Hint */}
      {gameState === 'PLAYING' && !pointerLocked && !armoryOpen && !onlineDead && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-20 -translate-x-1/2 rounded-lg border border-white/15 bg-slate-950/85 px-3.5 py-1.5 text-xs font-medium text-white">
          {isAr ? 'اضغط داخل الساحة لقفل الماوس والتصويب' : 'Click the arena to lock mouse aim'}
        </div>
      )}

      {/* Brief Respawn Banner during Online 1v1 */}
      {gameState === 'PLAYING' && isOnline1v1 && onlineDead && (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-rose-950/45">
          <div className="rounded-2xl border border-rose-400/50 bg-slate-950/90 px-8 py-5 text-center text-white shadow-2xl">
            <p className="font-display text-2xl font-black text-rose-400">
              {isAr ? 'تم إقصاؤك!' : 'Eliminated!'}
            </p>
            <p className="mt-1 text-xs text-slate-300">
              {isAr ? 'إعادة الظهور خلال لحظات...' : 'Respawning momentarily...'}
            </p>
          </div>
        </div>
      )}

      {/* Mode Selection Start Menu */}
      {gameState === 'MENU' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-slate-950/68 p-4">
          <div className="w-full max-w-3xl rounded-2xl border border-white/15 bg-slate-900/95 p-6 text-center text-white shadow-2xl sm:p-7">
            <p className="text-xs font-semibold text-amber-400">
              {isAr ? 'تضاريس جبلية · 25 سلاح · أونلاين 1v1 بالكود بدون تسجيل دخول' : 'Rolling Hills · 25 Weapons · No-Login Online 1v1 via Room Code'}
            </p>
            <h1 className="font-display mt-2 text-3xl font-bold">
              {isAr ? 'لعبة شوتر' : 'Shooter Game'}
            </h1>

            {/* 4 Game Modes */}
            <div className="mt-5 grid grid-cols-2 gap-3 text-start sm:grid-cols-4">
              <button
                type="button"
                onClick={() => setMode('online_1v1')}
                className={`rounded-xl border p-3.5 transition-colors cursor-pointer ${
                  mode === 'online_1v1'
                    ? 'border-violet-400 bg-violet-500/20 text-white'
                    : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-violet-400/50'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold text-violet-300">
                  <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isAr ? 'أونلاين 1v1' : 'Online 1v1'}</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                  {isAr ? 'ضد صديقك بالكود مباشرة، بدون تسجيل أو بوتات!' : '1v1 by room code — no login, zero bots!'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('standard')}
                className={`rounded-xl border p-3.5 transition-colors cursor-pointer ${
                  mode === 'standard'
                    ? 'border-amber-400 bg-amber-500/15 text-white'
                    : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold text-amber-400">
                  <Swords className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isAr ? 'طور عادي' : 'Standard'}</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                  {isAr ? '25 سلاح، صحة 100 (+20 كل 8ث)، ومؤشر تصويب.' : 'All 25 guns, 100 HP (+20/8s), full HUD.'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('hardcore')}
                className={`rounded-xl border p-3.5 transition-colors cursor-pointer ${
                  mode === 'hardcore'
                    ? 'border-rose-500 bg-rose-500/15 text-white'
                    : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold text-rose-400">
                  <Skull className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isAr ? 'هارد كور' : 'Hardcore'}</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                  {isAr ? 'ضرر 1.75x، صحة 100 + ميدكت (+10) كل 10ث.' : '1.75x dmg, 100 HP + random +10 Medkit.'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('gungame')}
                className={`rounded-xl border p-3.5 transition-colors cursor-pointer ${
                  mode === 'gungame'
                    ? 'border-emerald-400 bg-emerald-500/15 text-white'
                    : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-400">
                  <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isAr ? 'سباق الأسلحة' : 'Gun Game'}</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                  {isAr ? 'كل قتلة ترقّيك لسلاح أقوى حتى #25 باريت!' : 'Upgrade on every kill up to #25 Barrett!'}
                </p>
              </button>
            </div>

            {mode === 'online_1v1' && (
              <ShooterOnlinePanel
                lang={lang}
                nickname={nickname}
                onChangeNickname={handleChangeNickname}
                lobbyStatus={onlineLobbyStatus}
                roomCode={onlineRoomCode}
                isHost={onlineIsHost}
                opponentName={onlineOpponentName}
                errorMsg={onlineError}
                onCreateRoom={() => actionsRef.current.createOnlineRoom()}
                onJoinRoom={(code) => actionsRef.current.joinOnlineRoom(code)}
                onStartMatch={() => actionsRef.current.startOnlineMatch()}
                onLeaveRoom={() => actionsRef.current.leaveOnlineRoom()}
              />
            )}

            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-slate-950/60 p-3 text-xs text-slate-300 sm:grid-cols-3">
              <div><span className="font-mono font-bold text-amber-400">WASD / ↑↓←→</span> — {isAr ? 'حركة' : 'Move'}</div>
              <div><span className="font-mono font-bold text-orange-400">G</span> — {isAr ? 'قنبلة (50 ضرر / 10ث)' : 'Frag (50 DMG / 10s)'}</div>
              <div><span className="font-mono font-bold text-sky-400">Ctrl</span> — {isAr ? 'زحلقة' : 'Slide'}</div>
              <div><span className="font-mono font-bold text-amber-400">RMB / Q</span> — {isAr ? 'سكوب شفاف' : 'Clear Scope'}</div>
              <div><span className="font-mono font-bold text-amber-400">B / F</span> — {isAr ? '25 سلاح / زوم' : 'Armory / Zoom'}</div>
              <div><span className="font-mono font-bold text-amber-400">1–6 / E / R</span> — {isAr ? 'تبديل / تعبئة' : 'Swap / Reload'}</div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {mode !== 'online_1v1' && (
                <button
                  type="button"
                  onClick={() => actionsRef.current.startPlay(mode)}
                  className="min-h-[48px] rounded-xl bg-amber-500 px-8 py-3 text-base font-bold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
                >
                  {isAr ? 'ابدأ القتال الآن' : 'Deploy Now'}
                </button>
              )}
              <button
                type="button"
                onClick={handleExit}
                className="min-h-[48px] rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 cursor-pointer"
              >
                {isAr ? 'رجوع للموقع' : 'Back to Site'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Eliminated / Respawn Overlay */}
      {gameState === 'DEAD' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-rose-950/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-900/95 p-7 text-center text-white shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-rose-400">
              {isAr ? 'تم إقصاؤك!' : 'You Were Eliminated'}
            </h2>
            <p className="mt-2 font-mono text-sm text-slate-300 tabular-nums">
              {isAr
                ? `القتلات: ${kills} · إصابات الرأس: ${headshots} · الأفضل: ${bestKills}`
                : `Kills: ${kills} · Headshots: ${headshots} · Best: ${bestKills}`}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => actionsRef.current.respawnPlayer()}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-500 px-7 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'إعادة من البداية' : 'Restart Match'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setGameState('MENU');
                  stateRef.current = 'MENU';
                }}
                className="min-h-[46px] rounded-xl border border-white/15 bg-white/5 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/10 cursor-pointer"
              >
                {isAr ? 'تغيير الطور' : 'Change Mode'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gun Game / Online 1v1 Victory Overlay */}
      {gameState === 'VICTORY' && (
        <div
          className={`fixed inset-0 z-40 flex items-center justify-center p-4 ${
            isOnline1v1 && onlineWinner === 'opp' ? 'bg-rose-950/78' : 'bg-emerald-950/78'
          }`}
        >
          <div
            className={`w-full max-w-md rounded-2xl border bg-slate-900/95 p-7 text-center text-white shadow-2xl ${
              isOnline1v1 && onlineWinner === 'opp' ? 'border-rose-400/40' : 'border-emerald-400/40'
            }`}
          >
            <Trophy className="mx-auto h-12 w-12 text-amber-400" aria-hidden="true" />
            <h2
              className={`font-display mt-3 text-3xl font-bold ${
                isOnline1v1 && onlineWinner === 'opp' ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {isOnline1v1
                ? onlineWinner === 'me'
                  ? isAr ? 'فزت بالتحدي 1v1!' : 'You Won the 1v1!'
                  : isAr ? 'فاز صديقك بالتحدي!' : 'Opponent Won!'
                : isAr ? 'فزت بسباق الأسلحة!' : 'Gun Game Victory!'}
            </h2>
            <p className="mt-2 font-mono text-sm text-slate-300 tabular-nums">
              {isOnline1v1
                ? `${nickname || (isAr ? 'أنت' : 'YOU')} ${onlineMyKills} — ${onlineOppKills} ${onlineOpponentName || (isAr ? 'الخصم' : 'OPP')}`
                : isAr
                  ? `الوقت: ${victorySec} ث · الأفضل: ${bestGgSec} ث · إصابات الرأس: ${headshots}`
                  : `Time: ${victorySec}s · Best: ${bestGgSec}s · Headshots: ${headshots}`}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() =>
                  isOnline1v1
                    ? actionsRef.current.rematchOnline()
                    : actionsRef.current.startPlay('gungame')
                }
                className="min-h-[46px] rounded-xl bg-amber-500 px-7 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                {isOnline1v1
                  ? isAr ? 'جولة جديدة بنفس الكود' : 'Rematch Same Code'
                  : isAr ? 'العب مرة أخرى' : 'Play Again'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setGameState('MENU');
                  stateRef.current = 'MENU';
                }}
                className="min-h-[46px] rounded-xl border border-white/15 bg-white/5 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/10 cursor-pointer"
              >
                {isAr ? 'القائمة' : 'Menu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
