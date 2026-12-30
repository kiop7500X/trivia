import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
  FastForward,
  Flag,
  Flame,
  Footprints,
  Gavel,
  Hand,
  LogOut,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { Language } from '../../types';
import {
  playCardSound,
  playCrowdRoar,
  playDribbleSound,
  playGoalFanfare,
  playKickSound,
  playPassSound,
  playPostClang,
  playPowerChargeSound,
  playPowerShotSound,
  playSaveSound,
  playSlapSound,
  playSlideSound,
  playWhistleSound,
} from './careerAudio';
import type { CareerPosition, MatchFixture } from './careerData';

export interface LiveMatchResult {
  teamScore: number;
  oppScore: number;
  goals: number;
  assists: number;
  dribbles: number;
  rating: number;
}

interface CareerPitch3DProps {
  lang: Language;
  soundEnabled: boolean;
  onToggleSound: () => void;
  playerName: string;
  playerPosition: CareerPosition;
  playerOverall: number;
  fixture: MatchFixture;
  careerGoalsBefore: number;
  isReferee?: boolean;
  isGoalkeeper?: boolean;
  onFinish: (result: LiveMatchResult) => void;
  onAbortToHub: () => void;
}

type CelebrationStyle = 'siuuu' | 'slide' | 'roar' | 'flip';

interface HudSnapshot {
  minute: number;
  half: 1 | 2;
  teamScore: number;
  oppScore: number;
  myGoals: number;
  myAssists: number;
  myDribbles: number;
  mySaves: number;
  myYellows: number;
  myRed: boolean;
  homeReds: number;
  awayReds: number;
  stamina: number;
  shotPower: number;
  powerShotCd: number;
  powerCharging: boolean;
  dribbleCd: number;
  slideCd: number;
  slapCd: number;
  hasBall: boolean;
  teammateHasBall: boolean;
  pointerLocked: boolean;
  cameraMode: 'fp' | 'tp';
  phase:
    | 'kickoff'
    | 'playing'
    | 'celebrating'
    | 'goal_conceded'
    | 'teammate_goal'
    | 'set_piece_choice'
    | 'set_piece_aim'
    | 'set_piece_flight'
    | 'ref_goal_decision'
    | 'ref_foul_decision'
    | 'halftime'
    | 'red_card'
    | 'fulltime';
  setPiece: {
    kind: 'penalty' | 'freekick';
    team: 'home' | 'away';
    takerName: string;
  } | null;
  refDecision: {
    kind: 'goal' | 'foul';
    team: 'home' | 'away';
    foulKind?: 'penalty' | 'freekick';
    label: string;
  } | null;
  celebrationStyle: CelebrationStyle;
  lastScorerLabel: string;
  cardBanner: { kind: 'yellow' | 'red'; label: string } | null;
  toastText: string;
  toastKind: 'goal' | 'assist' | 'skill' | 'save' | 'info' | 'foul';
}

interface FieldActor {
  id: string;
  team: 'home' | 'away'; // home = user's team (attacks -Z), away = opponent (attacks +Z)
  isGk: boolean;
  isUser: boolean;
  role: 'GK' | 'LB' | 'CB' | 'RB' | 'CM' | 'CAM' | 'LW' | 'ST' | 'RW';
  number: number;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  stridePhase: number;
  stunTimer: number;
  flopTimer: number;
  flopAge: number;
  flopSide: number;
  slideTimer: number;
  slideVx: number;
  slideVz: number;
  slideHitDone: boolean;
  yellowCards: number;
  sentOff: boolean;
  kickTimer: number;
  diveOffset: number;
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  torso: THREE.Mesh;
}

const PITCH_W = 72;
const PITCH_L = 108;
const HALF_W = PITCH_W / 2;
const HALF_L = PITCH_L / 2;
const GOAL_HALF_W = 4.6;
const GOAL_H = 2.95;
const MATCH_REAL_SECONDS = 90; // 1 game minute per real second!

const _v3 = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();

function createPitchTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 1536;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Lush mowed turf stripes
  const stripes = 14;
  const stripeH = h / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1f7a3d' : '#258746';
    ctx.fillRect(0, i * stripeH, w, stripeH + 1);
  }

  // Subtle organic grass speckle
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 4200; i++) {
    const gx = Math.random() * w;
    const gy = Math.random() * h;
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Regulation white lines
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 6;
  const pad = 42;
  const pw = w - pad * 2;
  const ph = h - pad * 2;

  ctx.strokeRect(pad, pad, pw, ph);
  // Halfway line
  ctx.beginPath();
  ctx.moveTo(pad, h / 2);
  ctx.lineTo(w - pad, h / 2);
  ctx.stroke();

  // Center circle & spot
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 118, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 9, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes (top = opp goal -Z, bottom = player goal +Z)
  const boxW = pw * 0.6;
  const boxH = ph * 0.16;
  const sixW = pw * 0.28;
  const sixH = ph * 0.055;
  ctx.strokeRect(w / 2 - boxW / 2, pad, boxW, boxH);
  ctx.strokeRect(w / 2 - boxW / 2, h - pad - boxH, boxW, boxH);
  ctx.strokeRect(w / 2 - sixW / 2, pad, sixW, sixH);
  ctx.strokeRect(w / 2 - sixW / 2, h - pad - sixH, sixW, sixH);

  // Penalty spots & arcs
  ctx.beginPath();
  ctx.arc(w / 2, pad + boxH * 0.66, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w / 2, h - pad - boxH * 0.66, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w / 2, pad + boxH * 0.66, 100, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, h - pad - boxH * 0.66, 100, 1.2 * Math.PI, 1.8 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNumberBadgeTexture(num: number, bgHex: string, fgHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = fgHex;
  ctx.font = 'bold 74px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num), 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function contrastText(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2) || 'ff', 16);
  const g = parseInt(clean.slice(2, 4) || 'ff', 16);
  const b = parseInt(clean.slice(4, 6) || 'ff', 16);
  return r * 0.299 + g * 0.587 + b * 0.114 > 160 ? '#111827' : '#ffffff';
}

function createCompositePlayer(
  primaryHex: string,
  secondaryHex: string,
  jerseyNum: number,
  isGk: boolean
): {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  torso: THREE.Mesh;
} {
  const group = new THREE.Group();

  // Contact shadow disc grounded at y = 0.02
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 14),
    new THREE.MeshBasicMaterial({ color: 0x051a0c, transparent: true, opacity: 0.42, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const skinColors = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac];
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColors[jerseyNum % skinColors.length],
    roughness: 0.72,
    metalness: 0.02,
  });
  const kitColor = isGk ? '#22d3ee' : primaryHex;
  const shortsColor = isGk ? '#0f172a' : secondaryHex;

  const jerseyMat = new THREE.MeshStandardMaterial({ color: kitColor, roughness: 0.55, metalness: 0.04 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: shortsColor, roughness: 0.62, metalness: 0.04 });
  const bootMat = new THREE.MeshStandardMaterial({ color: isGk ? '#facc15' : '#111827', roughness: 0.28, metalness: 0.2 });
  const hairMat = new THREE.MeshStandardMaterial({ color: jerseyNum % 3 === 0 ? 0x3b2618 : 0x18181b, roughness: 0.85 });

  // Torso (jersey)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.58, 0.28), jerseyMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  group.add(torso);

  // Back number plate
  const numTex = createNumberBadgeTexture(jerseyNum, kitColor, contrastText(kitColor));
  const numPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.34),
    new THREE.MeshBasicMaterial({ map: numTex })
  );
  numPlate.position.set(0, 0.02, 0.145);
  torso.add(numPlate);

  // Shorts / hips
  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.26, 0.28), shortsMat);
  hips.position.y = 0.78;
  hips.castShadow = true;
  group.add(hips);

  // Head + hair cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), skinMat);
  head.position.y = 1.63;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.set(0, 1.65, 0.01);
  group.add(hair);

  // Helper for limbs
  const makeLeg = (xOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.7, 0);
    const sock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, 0.16), jerseyMat);
    sock.position.y = -0.32;
    sock.castShadow = true;
    leg.add(sock);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.3), bootMat);
    boot.position.set(0, -0.64, -0.06);
    leg.add(boot);
    group.add(leg);
    return leg;
  };

  const makeArm = (xOff: number) => {
    const arm = new THREE.Group();
    arm.position.set(xOff, 1.38, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.24, 0.14), jerseyMat);
    sleeve.position.y = -0.1;
    arm.add(sleeve);
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.3, 0.12), skinMat);
    forearm.position.y = -0.34;
    arm.add(forearm);
    if (isGk) {
      const glove = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.15, 0.15),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38 })
      );
      glove.position.y = -0.5;
      arm.add(glove);
    }
    group.add(arm);
    return arm;
  };

  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);
  const leftArm = makeArm(-0.33);
  const rightArm = makeArm(0.33);

  return { group, leftLeg, rightLeg, leftArm, rightArm, torso };
}

function buildGoal(zPos: number, faceDir: number): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.55 });
  const netMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    wireframe: true,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
  });

  const postGeo = new THREE.CylinderGeometry(0.085, 0.085, GOAL_H, 10);
  const leftPost = new THREE.Mesh(postGeo, postMat);
  leftPost.position.set(-GOAL_HALF_W, GOAL_H / 2, 0);
  const rightPost = new THREE.Mesh(postGeo, postMat);
  rightPost.position.set(GOAL_HALF_W, GOAL_H / 2, 0);
  const crossGeo = new THREE.CylinderGeometry(0.085, 0.085, GOAL_HALF_W * 2 + 0.16, 10);
  const crossbar = new THREE.Mesh(crossGeo, postMat);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, GOAL_H, 0);

  const depth = 2.4 * -faceDir;
  const backNet = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_HALF_W * 2, GOAL_H, 14, 7), netMat);
  backNet.position.set(0, GOAL_H / 2, depth);
  const topNet = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_HALF_W * 2, Math.abs(depth), 14, 5), netMat);
  topNet.rotation.x = Math.PI / 2;
  topNet.position.set(0, GOAL_H, depth / 2);
  const sideGeo = new THREE.PlaneGeometry(Math.abs(depth), GOAL_H, 5, 7);
  const leftNet = new THREE.Mesh(sideGeo, netMat);
  leftNet.rotation.y = Math.PI / 2;
  leftNet.position.set(-GOAL_HALF_W, GOAL_H / 2, depth / 2);
  const rightNet = new THREE.Mesh(sideGeo, netMat);
  rightNet.rotation.y = Math.PI / 2;
  rightNet.position.set(GOAL_HALF_W, GOAL_H / 2, depth / 2);

  g.add(leftPost, rightPost, crossbar, backNet, topNet, leftNet, rightNet);
  g.position.set(0, 0, zPos);
  return g;
}

const FORMATION_HOME: Array<{ role: FieldActor['role']; x: number; z: number; num: number }> = [
  { role: 'GK', x: 0, z: 50, num: 1 },
  { role: 'LB', x: -24, z: 34, num: 3 },
  { role: 'CB', x: -10, z: 39, num: 4 },
  { role: 'CB', x: 10, z: 39, num: 5 },
  { role: 'RB', x: 24, z: 34, num: 2 },
  { role: 'CM', x: -15, z: 20, num: 8 },
  { role: 'CM', x: 15, z: 20, num: 6 },
  { role: 'CAM', x: 0, z: 9, num: 10 },
  { role: 'LW', x: -24, z: -5, num: 11 },
  { role: 'ST', x: 0, z: -7, num: 9 },
  { role: 'RW', x: 24, z: -5, num: 7 },
];

export function CareerPitch3D({
  lang,
  soundEnabled,
  onToggleSound,
  playerName,
  playerPosition,
  playerOverall,
  fixture,
  careerGoalsBefore,
  isReferee = false,
  isGoalkeeper = false,
  onFinish,
  onAbortToHub,
}: CareerPitch3DProps) {
  const isUserGk = !isReferee && (isGoalkeeper || playerPosition === 'GK');
  const mountRef = useRef<HTMLDivElement | null>(null);
  const radarRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;

  const actionsRef = useRef<{
    shootTap: () => void;
    triggerPowerShot: () => void;
    passOrCall: () => void;
    triggerDribble: () => void;
    triggerSlide: () => void;
    triggerSlap: () => void;
    gkCatch: () => void;
    gkParry: () => void;
    gkDive: (dir: -1 | 1) => void;
    gkPunt: () => void;
    takeSetPieceSelf: () => void;
    takeSetPieceTeammate: () => void;
    executeOpponentSetPiece: () => void;
    shootSetPiece: (isPower: boolean) => void;
    refAwardPenalty: (team: 'home' | 'away') => void;
    refAwardFreeKick: (team: 'home' | 'away') => void;
    refBookClosest: (isRed: boolean) => void;
    refDecideGoal: (count: boolean) => void;
    refDecideFoul: (callIt: boolean) => void;
    startSecondHalf: () => void;
    toggleCamera: () => void;
    celebrate: (style: CelebrationStyle) => void;
    continueAfterGoal: () => void;
    skipRest: () => void;
  }>({
    shootTap: () => {},
    triggerPowerShot: () => {},
    passOrCall: () => {},
    triggerDribble: () => {},
    triggerSlide: () => {},
    triggerSlap: () => {},
    gkCatch: () => {},
    gkParry: () => {},
    gkDive: () => {},
    gkPunt: () => {},
    takeSetPieceSelf: () => {},
    takeSetPieceTeammate: () => {},
    executeOpponentSetPiece: () => {},
    shootSetPiece: () => {},
    refAwardPenalty: () => {},
    refAwardFreeKick: () => {},
    refBookClosest: () => {},
    refDecideGoal: () => {},
    refDecideFoul: () => {},
    startSecondHalf: () => {},
    toggleCamera: () => {},
    celebrate: () => {},
    continueAfterGoal: () => {},
    skipRest: () => {},
  });

  const [hud, setHud] = useState<HudSnapshot>({
    minute: 0,
    half: 1,
    teamScore: 0,
    oppScore: 0,
    myGoals: 0,
    myAssists: 0,
    myDribbles: 0,
    mySaves: 0,
    myYellows: 0,
    myRed: false,
    homeReds: 0,
    awayReds: 0,
    stamina: 100,
    shotPower: 0,
    powerShotCd: 0,
    powerCharging: false,
    dribbleCd: 0,
    slideCd: 0,
    slapCd: 0,
    hasBall: false,
    teammateHasBall: false,
    pointerLocked: false,
    cameraMode: 'fp',
    phase: 'kickoff',
    setPiece: null,
    refDecision: null,
    celebrationStyle: 'siuuu',
    lastScorerLabel: '',
    cardBanner: null,
    toastText: '',
    toastKind: 'info',
  });

  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const finishOnceRef = useRef(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x5c9be0);
    scene.fog = new THREE.Fog(0x9ec2ea, 95, 290);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      72,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      460
    );

    // Golden-hour shaded sunlight + cool sky/turf hemisphere fill + warm stadium rim
    const hemi = new THREE.HemisphereLight(0xd9ecff, 0x164a28, 0.92);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffe6bd, 1.45);
    sun.position.set(52, 68, 34);
    if (!isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -74;
      sun.shadow.camera.right = 74;
      sun.shadow.camera.top = 78;
      sun.shadow.camera.bottom = -78;
      sun.shadow.camera.near = 10;
      sun.shadow.camera.far = 210;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.025;
    }
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0xaad2ff, 0.55);
    rim.position.set(-55, 34, -65);
    scene.add(rim);

    // Shaded Sun orb partially veiled behind drifting translucent clouds
    const sunGroup = new THREE.Group();
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(9, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false })
    );
    const sunHalo = new THREE.Mesh(
      new THREE.CircleGeometry(22, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffe29a,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    sunHalo.lookAt(0, 0, 0);
    sunGroup.add(sunOrb, sunHalo);
    sunGroup.position.set(95, 118, 62);
    scene.add(sunGroup);

    // Soft clouds covering/shading the sun & drifting across the sky
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xeef5fc,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      fog: false,
    });
    const clouds: THREE.Group[] = [];
    const buildCloud = (cx: number, cy: number, cz: number, sc: number) => {
      const cg = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(6 + (i % 2) * 3, 12, 10), cloudMat);
        puff.position.set((i - 1.5) * 6.5, (i % 2) * 1.4, (i % 3 - 1) * 2.5);
        puff.scale.set(1.5, 0.58, 1.1);
        cg.add(puff);
      }
      cg.position.set(cx, cy, cz);
      cg.scale.setScalar(sc);
      scene.add(cg);
      clouds.push(cg);
    };
    // Cloud directly shading/veiling the sun!
    buildCloud(80, 104, 52, 1.9);
    buildCloud(94, 110, 62, 1.35);
    buildCloud(-65, 92, -95, 1.6);
    buildCloud(30, 98, -110, 1.4);
    buildCloud(-90, 88, 25, 1.5);
    buildCloud(105, 90, -35, 1.3);

    // Surrounding terrain apron
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(460, 460),
      new THREE.MeshStandardMaterial({ color: 0x164f2b, roughness: 0.96 })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.05;
    apron.receiveShadow = true;
    scene.add(apron);

    // Pitch plane with striped canvas texture
    const pitchTex = createPitchTexture();
    pitchTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const pitchMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(PITCH_W + 10, PITCH_L + 12),
      new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.88, metalness: 0.02 })
    );
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.receiveShadow = true;
    scene.add(pitchMesh);

    // Subtle stadium roof shadow band across the sunlit grass (feels super realistic!)
    const shadeMat = new THREE.MeshBasicMaterial({
      color: 0x051423,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const eastShade = new THREE.Mesh(new THREE.PlaneGeometry(18, PITCH_L + 12), shadeMat);
    eastShade.rotation.x = -Math.PI / 2;
    eastShade.position.set(HALF_W - 4, 0.015, 0);
    const northShade = new THREE.Mesh(new THREE.PlaneGeometry(PITCH_W + 10, 14), shadeMat);
    northShade.rotation.x = -Math.PI / 2;
    northShade.position.set(0, 0.014, -HALF_L + 3);
    scene.add(eastShade, northShade);

    // Goals (opponent goal at -HALF_L, own goal at +HALF_L)
    const oppGoal = buildGoal(-HALF_L, 1);
    const homeGoal = buildGoal(HALF_L, -1);
    oppGoal.traverse((c) => { if ((c as THREE.Mesh).isMesh) c.castShadow = !isSoftwareGl; });
    homeGoal.traverse((c) => { if ((c as THREE.Mesh).isMesh) c.castShadow = !isSoftwareGl; });
    scene.add(oppGoal, homeGoal);

    // Glowing perimeter LED advertising boards
    const adMatA = new THREE.MeshStandardMaterial({
      color: fixture.playerPrimary,
      emissive: new THREE.Color(fixture.playerPrimary),
      emissiveIntensity: 0.35,
      roughness: 0.45,
    });
    const adMatB = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.22,
      roughness: 0.5,
    });
    const boardSideGeo = new THREE.BoxGeometry(0.45, 1.15, PITCH_L + 12);
    const boardEndGeo = new THREE.BoxGeometry(PITCH_W + 10, 1.15, 0.45);
    const leftBoard = new THREE.Mesh(boardSideGeo, adMatA);
    leftBoard.position.set(-HALF_W - 5.5, 0.57, 0);
    const rightBoard = new THREE.Mesh(boardSideGeo, adMatA);
    rightBoard.position.set(HALF_W + 5.5, 0.57, 0);
    const northBoard = new THREE.Mesh(boardEndGeo, adMatB);
    northBoard.position.set(0, 0.57, -HALF_L - 6.5);
    const southBoard = new THREE.Mesh(boardEndGeo, adMatB);
    southBoard.position.set(0, 0.57, HALF_L + 6.5);
    scene.add(leftBoard, rightBoard, northBoard, southBoard);

    // Team technical dugouts / benches along the left touchline
    const benchMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.55 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.38, roughness: 0.1 });
    [-12, 12].forEach((bz) => {
      const shelter = new THREE.Group();
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.1, 8), glassMat);
      back.position.set(-0.9, 1.05, 0);
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 8.2), benchMat);
      top.position.set(0, 2.15, 0);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.5, 7.2), benchMat);
      seat.position.set(-0.4, 0.45, 0);
      shelter.add(back, top, seat);
      shelter.position.set(-HALF_W - 3.6, 0, bz);
      scene.add(shelter);
    });

    // Corner flags
    const flagPoleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    const flagClothMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.7, side: THREE.DoubleSide });
    [[-HALF_W, -HALF_L], [HALF_W, -HALF_L], [-HALF_W, HALF_L], [HALF_W, HALF_L]].forEach(([fx, fz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.65, 6), flagPoleMat);
      pole.position.set(fx, 0.82, fz);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.32), flagClothMat);
      cloth.position.set(fx + 0.25, 1.44, fz);
      scene.add(pole, cloth);
    });

    // Massive Multi-Tiered Stadium Grandstands + Roof Overhangs + Enclosed Corners!
    const standMat = new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.88 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x172130, roughness: 0.42, metalness: 0.48 });
    const trimMat = new THREE.MeshStandardMaterial({
      color: fixture.playerSecondary,
      emissive: new THREE.Color(fixture.playerPrimary),
      emissiveIntensity: 0.12,
      roughness: 0.5,
    });
    const buildStand = (w: number, d: number, x: number, z: number, ry: number) => {
      const sg = new THREE.Group();
      for (let tier = 0; tier < 4; tier++) {
        const block = new THREE.Mesh(new THREE.BoxGeometry(w, 4.4 + tier * 2.7, d * 0.34), standMat);
        block.position.set(0, 2.2 + tier * 2.35, tier * 4.4);
        block.castShadow = !isSoftwareGl;
        block.receiveShadow = true;
        sg.add(block);
        // Bright fascia ribbon between tiers
        const ribbon = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.38, 0.25), trimMat);
        ribbon.position.set(0, 4.35 + tier * 3.7, tier * 4.4 - d * 0.17);
        sg.add(ribbon);
      }
      // Overhanging roof casting realistic stadium shade!
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 6, 1.1, 21), roofMat);
      roof.position.set(0, 21.5, 6.2);
      roof.castShadow = !isSoftwareGl;
      sg.add(roof);
      sg.position.set(x, 0, z);
      sg.rotation.y = ry;
      scene.add(sg);
    };
    buildStand(PITCH_W + 26, 18, 0, -HALF_L - 14, Math.PI);
    buildStand(PITCH_W + 26, 18, 0, HALF_L + 14, 0);
    buildStand(PITCH_L + 26, 18, -HALF_W - 13, 0, -Math.PI / 2);
    buildStand(PITCH_L + 26, 18, HALF_W + 13, 0, Math.PI / 2);

    // 4 Corner enclosure blocks so stadium looks monumental & seamless
    [
      [-HALF_W - 18, -HALF_L - 19],
      [HALF_W + 18, -HALF_L - 19],
      [-HALF_W - 18, HALF_L + 19],
      [HALF_W + 18, HALF_L + 19],
    ].forEach(([cx, cz]) => {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(22, 21, 22), standMat);
      corner.position.set(cx, 10.5, cz);
      scene.add(corner);
    });

    // Dense Animated Instanced Crowd (1,400 fans filling all 4 grandstands!)
    const crowdGeo = new THREE.BoxGeometry(0.66, 1.18, 0.56);
    const crowdMat = new THREE.MeshStandardMaterial({ roughness: 0.78 });
    const crowdCount = isSoftwareGl ? 620 : 1400;
    const crowd = new THREE.InstancedMesh(crowdGeo, crowdMat, crowdCount);
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    const cPalette = [
      fixture.playerPrimary,
      fixture.playerSecondary,
      fixture.opponentPrimary,
      '#f8fafc',
      '#facc15',
      '#1e293b',
      '#38bdf8',
    ];
    for (let i = 0; i < crowdCount; i++) {
      const side = i % 4;
      const tier = Math.floor(Math.random() * 4);
      const y = 3.2 + tier * 3.85 + Math.random() * 0.65;
      const dist = 12.2 + tier * 4.4 + (Math.random() - 0.5) * 1.1;
      if (side === 0) {
        dummy.position.set((Math.random() - 0.5) * (PITCH_W + 22), y, -HALF_L - dist);
      } else if (side === 1) {
        dummy.position.set((Math.random() - 0.5) * (PITCH_W + 22), y, HALF_L + dist);
      } else if (side === 2) {
        dummy.position.set(-HALF_W - dist, y, (Math.random() - 0.5) * (PITCH_L + 18));
      } else {
        dummy.position.set(HALF_W + dist, y, (Math.random() - 0.5) * (PITCH_L + 18));
      }
      dummy.rotation.y = Math.random() * 0.4 - 0.2;
      dummy.scale.set(0.9 + Math.random() * 0.22, 0.85 + Math.random() * 0.35, 0.9);
      dummy.updateMatrix();
      crowd.setMatrixAt(i, dummy.matrix);
      tmpCol.set(cPalette[i % cPalette.length]);
      crowd.setColorAt(i, tmpCol);
    }
    crowd.computeBoundingSphere();
    scene.add(crowd);

    // 4 Towering Stadium Floodlight Masts + Glowing Light Cones!
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.72 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.055,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beamGeo = new THREE.ConeGeometry(16, 48, 12, 1, true);
    beamGeo.translate(0, -24, 0);
    [
      [-HALF_W - 18, -HALF_L - 19],
      [HALF_W + 18, -HALF_L - 19],
      [-HALF_W - 18, HALF_L + 19],
      [HALF_W + 18, HALF_L + 19],
    ].forEach(([tx, tz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 38, 8), towerMat);
      pole.position.set(tx, 19, tz);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.8, 1.0), lampMat);
      bank.position.set(tx, 38, tz);
      bank.lookAt(0, 0, 0);
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(tx, 37.5, tz);
      beam.lookAt(0, 0, 0);
      beam.rotateX(Math.PI / 2);
      scene.add(pole, bank, beam);
    });

    // Football mesh
    const ballGeo = new THREE.SphereGeometry(0.24, 16, 14);
    const ballMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.36, metalness: 0.05 });
    const ballMesh = new THREE.Mesh(ballGeo, ballMat);
    ballMesh.castShadow = true;
    // Simple black patches so spin is super visible
    const patchGeo = new THREE.CircleGeometry(0.085, 5);
    const patchMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
    [[0, 0, 0.242], [0, 0.242, 0], [0.242, 0, 0], [-0.242, 0, 0], [0, -0.242, 0], [0, 0, -0.242]].forEach(([px, py, pz]) => {
      const p = new THREE.Mesh(patchGeo, patchMat);
      p.position.set(px, py, pz);
      p.lookAt(px * 2, py * 2, pz * 2);
      ballMesh.add(p);
    });
    scene.add(ballMesh);

    const ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.28, 12),
      new THREE.MeshBasicMaterial({ color: 0x051a0c, transparent: true, opacity: 0.45, depthWrite: false })
    );
    ballShadow.rotation.x = -Math.PI / 2;
    ballShadow.position.y = 0.025;
    scene.add(ballShadow);

    // Subtle aim ring for target teammate when passing
    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.85, 22),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.position.y = 0.04;
    targetRing.visible = false;
    scene.add(targetRing);

    // Fiery Power Shot aura & trailing sparks around the ball
    const powerAura = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 14, 12),
      new THREE.MeshBasicMaterial({
        color: 0xff6b00,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    powerAura.visible = false;
    scene.add(powerAura);

    const trailCount = 7;
    const powerTrail: THREE.Mesh[] = [];
    const trailPos: THREE.Vector3[] = [];
    const trailGeo = new THREE.SphereGeometry(0.2, 8, 8);
    for (let i = 0; i < trailCount; i++) {
      const m = new THREE.Mesh(
        trailGeo,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xfbbf24 : 0xef4444,
          transparent: true,
          opacity: 0.65 * (1 - i / trailCount),
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      m.scale.setScalar(1.05 - i * 0.11);
      m.visible = false;
      scene.add(m);
      powerTrail.push(m);
      trailPos.push(new THREE.Vector3());
    }

    // 3D dotted aiming arc for Free Kicks & Penalties
    const aimDots: THREE.Mesh[] = [];
    const aimDotGeo = new THREE.SphereGeometry(0.14, 8, 8);
    const aimDotMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    for (let i = 0; i < 9; i++) {
      const dot = new THREE.Mesh(aimDotGeo, aimDotMat);
      dot.visible = false;
      scene.add(dot);
      aimDots.push(dot);
    }

    // Confetti pool for goal celebrations
    const confettiCount = 90;
    const confettiGeo = new THREE.PlaneGeometry(0.26, 0.14);
    const confettiMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const confetti = new THREE.InstancedMesh(confettiGeo, confettiMat, confettiCount);
    confetti.visible = false;
    confetti.frustumCulled = false;
    const confPos = Array.from({ length: confettiCount }, () => new THREE.Vector3());
    const confVel = Array.from({ length: confettiCount }, () => new THREE.Vector3());
    for (let i = 0; i < confettiCount; i++) {
      tmpCol.set(i % 2 === 0 ? fixture.playerPrimary : i % 3 === 0 ? '#facc15' : fixture.playerSecondary);
      confetti.setColorAt(i, tmpCol);
    }
    scene.add(confetti);

    // First-person boots attached to camera (subtle visual grounding)
    const fpBoots = new THREE.Group();
    const bootM = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3, metalness: 0.18 });
    const soleM = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
    const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.32), bootM);
    leftBoot.position.set(-0.22, -0.78, -0.58);
    const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.32), bootM);
    rightBoot.position.set(0.22, -0.78, -0.58);
    const lStrip = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.03, 0.2), soleM);
    lStrip.position.set(0, -0.02, -0.02);
    leftBoot.add(lStrip);
    const rStrip = lStrip.clone();
    rightBoot.add(rStrip);
    fpBoots.add(leftBoot, rightBoot);
    camera.add(fpBoots);
    scene.add(camera);

    // Build all 11v11 players
    const actors: FieldActor[] = [];
    let userActor!: FieldActor;

    let placedUser = false;
    FORMATION_HOME.forEach((slot, idx) => {
      const targetRole = isUserGk ? 'GK' : playerPosition;
      const isUserSlot = !isReferee && !placedUser && slot.role === targetRole;
      if (isUserSlot) placedUser = true;
      const num = isUserSlot ? (isUserGk ? 1 : 10) : slot.num;
      const parts = createCompositePlayer(fixture.playerPrimary, fixture.playerSecondary, num, slot.role === 'GK');
      const actor: FieldActor = {
        id: `h-${idx}`,
        team: 'home',
        isGk: slot.role === 'GK',
        isUser: isUserSlot,
        role: slot.role,
        number: num,
        homeX: slot.x,
        homeZ: slot.z,
        x: slot.x,
        z: slot.z,
        vx: 0,
        vz: 0,
        yaw: 0,
        stridePhase: Math.random() * 6,
        stunTimer: 0,
        flopTimer: 0,
        flopAge: 0,
        flopSide: 1,
        slideTimer: 0,
        slideVx: 0,
        slideVz: 0,
        slideHitDone: false,
        yellowCards: 0,
        sentOff: false,
        kickTimer: 0,
        diveOffset: 0,
        ...parts,
      };
      actor.group.position.set(actor.x, 0, actor.z);
      scene.add(actor.group);
      actors.push(actor);
      if (isUserSlot) userActor = actor;
    });

    if (isReferee) {
      // Dedicated Crooked Referee avatar (classic black/yellow ref kit!)
      const refParts = createCompositePlayer('#111827', '#facc15', 0, false);
      userActor = {
        id: 'ref-user',
        team: 'home',
        isGk: false,
        isUser: true,
        role: 'CM',
        number: 0,
        homeX: 6,
        homeZ: 2,
        x: 6,
        z: 2,
        vx: 0,
        vz: 0,
        yaw: 0,
        stridePhase: 0,
        stunTimer: 0,
        flopTimer: 0,
        flopAge: 0,
        flopSide: 1,
        slideTimer: 0,
        slideVx: 0,
        slideVz: 0,
        slideHitDone: false,
        yellowCards: 0,
        sentOff: false,
        kickTimer: 0,
        diveOffset: 0,
        ...refParts,
      };
      userActor.group.position.set(userActor.x, 0, userActor.z);
      scene.add(userActor.group);
    } else if (!userActor) {
      userActor = actors[9]; // fallback ST
      userActor.isUser = true;
    }

    FORMATION_HOME.forEach((slot, idx) => {
      const num = slot.num;
      const parts = createCompositePlayer(fixture.opponentPrimary, fixture.opponentSecondary, num, slot.role === 'GK');
      const oppX = -slot.x;
      const oppZ = -slot.z;
      const actor: FieldActor = {
        id: `a-${idx}`,
        team: 'away',
        isGk: slot.role === 'GK',
        isUser: false,
        role: slot.role,
        number: num,
        homeX: oppX,
        homeZ: oppZ,
        x: oppX,
        z: oppZ,
        vx: 0,
        vz: 0,
        yaw: Math.PI,
        stridePhase: Math.random() * 6,
        stunTimer: 0,
        flopTimer: 0,
        flopAge: 0,
        flopSide: 1,
        slideTimer: 0,
        slideVx: 0,
        slideVz: 0,
        slideHitDone: false,
        yellowCards: 0,
        sentOff: false,
        kickTimer: 0,
        diveOffset: 0,
        ...parts,
      };
      actor.group.position.set(actor.x, 0, actor.z);
      actor.group.rotation.y = Math.PI;
      scene.add(actor.group);
      actors.push(actor);
    });

    // Difficulty scaling from club rating difference!
    const ratingDiff = fixture.opponentRating - fixture.playerTeamRating; // positive = opponent stronger
    const oppSpeedScale = THREE.MathUtils.clamp(0.84 + ratingDiff * 0.014, 0.68, 1.18);
    const oppPressRadius = THREE.MathUtils.clamp(12 + ratingDiff * 0.25, 8.5, 19);
    const oppGkSkill = THREE.MathUtils.clamp(0.58 + (fixture.opponentRating - 50) * 0.0085, 0.42, 0.96);
    const homeGkSkill = THREE.MathUtils.clamp(0.58 + (fixture.playerTeamRating - 50) * 0.008, 0.45, 0.94);
    const userSpeedBase = THREE.MathUtils.clamp(9.6 + (playerOverall - 60) * 0.065, 9.2, 12.6);

    // Match mutable state
    const ball = { x: 0, y: 0.24, z: 0, vx: 0, vy: 0, vz: 0 };
    let owner: FieldActor | null = userActor; // Give user the kickoff ball for instant fun!
    let lastTouchTeam: 'home' | 'away' = 'home';
    let lastUserPassAt = -999; // track assists!
    let lastPasser: FieldActor | null = null;
    let lastShooter: FieldActor | null = null;
    let pickCooldown = 0;

    let yaw = 0; // 0 looks toward -Z (opponent goal!)
    let pitch = -0.05;
    let cameraMode: 'fp' | 'tp' = 'fp';
    let stamina = 100;
    let dribbleCd = 0;
    let dribbleActiveTimer = 0;
    let dribbleDir = 1;
    let slideCd = 0;
    let slideActiveTimer = 0;
    let slideHitBall = false;
    let slideHitVictim = false;
    let slapCd = 0;
    let slapRecoil = 0;
    let powerShotCd = 0;
    let powerWindupTimer = 0;
    let powerTrailTimer = 0;
    let powerFromSetPiece = false;
    let isPowerBall = false;
    let cameraShake = 0;
    let aiTackleCooldown = 9.5;
    let userKnockedTimer = 0;
    let crowdCheerTimer = 0;
    let chargingShot = false;
    let shotPower = 0;
    // Delayed foul trigger so you SEE the full AI slide tackle & fall before the whistle!
    let pendingFoul: {
      timer: number;
      kind: 'penalty' | 'freekick';
      team: 'home' | 'away';
      x: number;
      z: number;
      offender: FieldActor | null;
    } | null = null;
    // Pending Crooked Referee decision (Goal count/cancel OR Foul call/ignore!)
    let refDecision: {
      kind: 'goal' | 'foul';
      team: 'home' | 'away';
      foulKind?: 'penalty' | 'freekick';
      label: string;
      x: number;
      z: number;
      offender?: FieldActor | null;
    } | null = null;

    let elapsedMatch = 0; // 0..90 seconds
    let half: 1 | 2 = 1;
    let halftimeDone = false;
    let teamScore = 0;
    let oppScore = 0;
    let myGoals = 0;
    let myAssists = 0;
    let myDribbles = 0;
    let mySaves = 0;
    let gkDiveTimer = 0;
    let gkDiveDir: -1 | 1 = 1;
    let myYellows = 0;
    let myRed = false;
    let homeReds = 0;
    let awayReds = 0;

    let phase: HudSnapshot['phase'] = 'kickoff';
    let phaseTimer = 1.4;
    let celebrationStyle: CelebrationStyle = 'siuuu';
    let celebrationTime = 0;
    let lastScorerLabel = '';
    let cardBanner: { kind: 'yellow' | 'red'; label: string } | null = null;
    let cardBannerTimer = 0;
    let toastText = '';
    let toastKind: HudSnapshot['toastKind'] = 'info';
    let toastTimer = 0;
    let pointerLocked = false;

    // Set-piece state (Free Kicks & Penalties)
    let setPiece: {
      kind: 'penalty' | 'freekick';
      team: 'home' | 'away';
      spotX: number;
      spotZ: number;
      taker: FieldActor | null;
      takerName: string;
      waitTimer: number;
      flightTimer: number;
      wallActors: FieldActor[];
      wallJumpTimer: number;
    } | null = null;

    const showToast = (text: string, kind: HudSnapshot['toastKind'], dur = 2.0) => {
      toastText = text;
      toastKind = kind;
      toastTimer = dur;
    };

    const showCard = (target: FieldActor, directRed: boolean, reasonAr: string, reasonEn: string) => {
      if (target.sentOff) return;
      target.yellowCards += 1;
      const isRed = directRed || target.yellowCards >= 2;
      if (soundRef.current) {
        playWhistleSound(isRed);
        playCardSound(isRed);
      }
      if (target.isUser) {
        myYellows = target.yellowCards;
        if (isRed) {
          myRed = true;
          homeReds += 1;
          cardBanner = {
            kind: 'red',
            label: lang === 'ar' ? `بطاقة حمراء — طرد! (${reasonAr})` : `RED CARD — SENT OFF! (${reasonEn})`,
          };
          cardBannerTimer = 4.0;
          phase = 'red_card';
          phaseTimer = 3.2;
          showToast(lang === 'ar' ? 'الحكم طردك من المباراة!' : 'Sent off by the referee!', 'foul', 3.4);
        } else {
          cardBanner = {
            kind: 'yellow',
            label: lang === 'ar' ? `بطاقة صفراء! (${reasonAr})` : `YELLOW CARD! (${reasonEn})`,
          };
          cardBannerTimer = 2.6;
        }
      } else if (isRed) {
        target.sentOff = true;
        target.group.visible = false;
        if (owner === target) owner = null;
        if (target.team === 'home') homeReds += 1;
        else awayReds += 1;
        cardBanner = {
          kind: 'red',
          label: lang === 'ar' ? `طرد للاعب #${target.number}! (${reasonAr})` : `RED CARD #${target.number}! (${reasonEn})`,
        };
        cardBannerTimer = 2.8;
      } else {
        cardBanner = {
          kind: 'yellow',
          label: lang === 'ar' ? `إنذار أصفر #${target.number}` : `Yellow Card #${target.number}`,
        };
        cardBannerTimer = 2.0;
      }
    };

    const spawnConfetti = (ox: number, oz: number) => {
      confetti.visible = true;
      for (let i = 0; i < confettiCount; i++) {
        confPos[i].set(ox + (Math.random() - 0.5) * 3, 1.4 + Math.random() * 1.4, oz + (Math.random() - 0.5) * 3);
        confVel[i].set((Math.random() - 0.5) * 11, 5 + Math.random() * 7, (Math.random() - 0.5) * 11);
      }
    };

    const resetPositionsForKickoff = (kickoffTeam: 'home' | 'away') => {
      actors.forEach((a) => {
        a.x = a.homeX;
        a.z = a.homeZ;
        a.vx = 0;
        a.vz = 0;
        a.stunTimer = 0;
        a.slideTimer = 0;
        a.diveOffset = 0;
        a.yaw = a.team === 'home' ? 0 : Math.PI;
        a.group.position.set(a.x, 0, a.z);
        a.group.rotation.set(0, a.yaw, 0);
      });
      userActor.x = isReferee ? 6 : isUserGk ? 0 : 0;
      userActor.z = isReferee ? 2.5 : isUserGk ? HALF_L - 2.6 : 2.8;
      yaw = isReferee ? 0.35 : 0;
      pitch = -0.05;
      ball.x = 0;
      ball.y = 0.24;
      ball.z = 0;
      ball.vx = 0;
      ball.vy = 0;
      ball.vz = 0;
      pickCooldown = 0.2;
      lastPasser = null;
      lastShooter = null;
      isPowerBall = false;
      powerTrailTimer = 0;
      powerWindupTimer = 0;
      setPiece = null;
      aimDots.forEach((d) => { d.visible = false; });
      owner = isUserGk
        ? actors.find((a) => a.team === 'away' && a.role === 'ST' && !a.sentOff) ?? null
        : kickoffTeam === 'home'
          ? isReferee
            ? actors.find((a) => a.team === 'home' && a.role === 'ST' && !a.sentOff) ?? actors[1] ?? null
            : userActor
          : actors.find((a) => a.team === 'away' && a.role === 'ST' && !a.sentOff) ?? null;
      confetti.visible = false;
    };

    const callSetPiece = (kind: 'penalty' | 'freekick', team: 'home' | 'away', rawX: number, rawZ: number) => {
      if (phase === 'red_card' || phase === 'fulltime' || phase === 'halftime') return;
      owner = null;
      chargingShot = false;
      shotPower = 0;
      powerWindupTimer = 0;
      isPowerBall = false;
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }

      const attackingNegZ = team === 'home';
      const spotX = kind === 'penalty' ? 0 : THREE.MathUtils.clamp(rawX, -HALF_W + 6, HALF_W - 6);
      const spotZ =
        kind === 'penalty'
          ? attackingNegZ
            ? -HALF_L + 11
            : HALF_L - 11
          : attackingNegZ
            ? THREE.MathUtils.clamp(rawZ, -HALF_L + 18, HALF_L - 12)
            : THREE.MathUtils.clamp(rawZ, -HALF_L + 12, HALF_L - 18);

      ball.x = spotX;
      ball.y = 0.24;
      ball.z = spotZ;
      ball.vx = 0;
      ball.vy = 0;
      ball.vz = 0;

      // Clear flopped/sliding animations cleanly
      actors.forEach((a) => {
        a.vx = 0;
        a.vz = 0;
        a.slideTimer = 0;
        a.stunTimer = 0;
      });
      userKnockedTimer = 0;

      const targetGoalZ = attackingNegZ ? -HALF_L : HALF_L;
      const toGoalX = 0 - spotX;
      const toGoalZ = targetGoalZ - spotZ;
      const toGoalLen = Math.max(0.1, Math.hypot(toGoalX, toGoalZ));
      const dirX = toGoalX / toGoalLen;
      const dirZ = toGoalZ / toGoalLen;
      const goalYaw = Math.atan2(-dirX, -dirZ);

      // Position defending GK on goal line
      const defTeam = team === 'home' ? 'away' : 'home';
      const defGk = actors.find((a) => a.team === defTeam && a.isGk);
      if (defGk) {
        defGk.x = 0;
        defGk.z = attackingNegZ ? -HALF_L + 1.5 : HALF_L - 1.5;
        defGk.yaw = attackingNegZ ? Math.PI : 0;
        defGk.diveOffset = 0;
      }

      // Clear box / build defensive wall for free kicks
      const wallActors: FieldActor[] = [];
      const perpX = -dirZ;
      const perpZ = dirX;
      let wallIdx = 0;
      actors.forEach((a) => {
        if (a.sentOff || a.isGk) return;
        if (kind === 'penalty') {
          // Push everyone outside penalty box
          const inBox = attackingNegZ ? a.z < -HALF_L + 17.5 : a.z > HALF_L - 17.5;
          if (inBox && Math.abs(a.x) < 17) {
            a.z = attackingNegZ ? -HALF_L + 19 + Math.random() * 4 : HALF_L - 19 - Math.random() * 4;
            a.x = (a.homeX * 0.7) + (Math.random() - 0.5) * 4;
          }
          a.yaw = goalYaw;
        } else if (a.team === defTeam && wallIdx < 3) {
          // 3-player defensive wall 10.2m ahead, offset slightly toward near side so far corner is open!
          const sideSign = spotX >= 0 ? -1 : 1;
          const offset = (wallIdx - 1) * 1.05 + sideSign * 1.35;
          a.x = spotX + dirX * 10.2 + perpX * offset;
          a.z = spotZ + dirZ * 10.2 + perpZ * offset;
          a.yaw = Math.atan2(dirX, dirZ);
          a.flopTimer = 0;
          wallActors.push(a);
          wallIdx++;
        } else if (Math.hypot(a.x - spotX, a.z - spotZ) < 6.5) {
          // Clear space around the ball
          a.x = spotX - dirX * 7 + (Math.random() - 0.5) * 10;
          a.z = spotZ - dirZ * 7 + (Math.random() - 0.5) * 6;
        }
      });

      const defaultTaker =
        team === 'home'
          ? isReferee
            ? actors.find((a) => a.team === 'home' && !a.isGk && !a.sentOff && (a.role === 'ST' || a.role === 'CAM')) ??
              actors.find((a) => a.team === 'home' && !a.isGk && !a.sentOff) ??
              null
            : userActor
          : actors.find((a) => a.team === 'away' && !a.isGk && !a.sentOff && (a.role === 'ST' || a.role === 'CAM')) ??
            actors.find((a) => a.team === 'away' && !a.isGk && !a.sentOff) ??
            null;

      if (defaultTaker) {
        defaultTaker.x = spotX - dirX * 2.2;
        defaultTaker.z = spotZ - dirZ * 2.2;
        defaultTaker.yaw = goalYaw;
        defaultTaker.flopTimer = 0;
      }

      if (!isReferee) {
        yaw = goalYaw;
        pitch = kind === 'penalty' ? -0.02 : 0.08;
      }

      setPiece = {
        kind,
        team,
        spotX,
        spotZ,
        taker: defaultTaker,
        takerName:
          team === 'home'
            ? isReferee
              ? `${fixture.playerTeamShort} #${defaultTaker?.number ?? 9}`
              : playerName
            : `${fixture.opponentShort} #${defaultTaker?.number ?? 9}`,
        waitTimer: team === 'away' || isReferee ? 1.85 : 999,
        flightTimer: 0,
        wallActors,
        wallJumpTimer: 0,
      };
      phase = 'set_piece_choice';
      if (soundRef.current) playWhistleSound(true);
      showToast(
        kind === 'penalty'
          ? team === 'home'
            ? lang === 'ar' ? 'ركلة جزاء لفريقك! اختر المسدد' : 'PENALTY for your team!'
            : lang === 'ar' ? 'ركلة جزاء للخصم!' : 'PENALTY to opponent!'
          : team === 'home'
            ? lang === 'ar' ? 'فاول / ركلة حرة لفريقك!' : 'FREE KICK for your team!'
            : lang === 'ar' ? 'فاول / ركلة حرة للخصم!' : 'FREE KICK to opponent!',
        'foul',
        2.8
      );
    };

    const startUserSetPieceAim = () => {
      if (!setPiece || setPiece.team !== 'home' || phase !== 'set_piece_choice') return;
      const targetGoalZ = -HALF_L;
      const toGoalX = -setPiece.spotX;
      const toGoalZ = targetGoalZ - setPiece.spotZ;
      const len = Math.max(0.1, Math.hypot(toGoalX, toGoalZ));
      const dirX = toGoalX / len;
      const dirZ = toGoalZ / len;
      const goalYaw = Math.atan2(-dirX, -dirZ);
      userActor.x = setPiece.spotX - dirX * 2.1;
      userActor.z = setPiece.spotZ - dirZ * 2.1;
      userActor.yaw = goalYaw;
      yaw = goalYaw;
      pitch = setPiece.kind === 'penalty' ? -0.02 : 0.09;
      setPiece.taker = userActor;
      setPiece.takerName = playerName;
      phase = 'set_piece_aim';
      showToast(
        lang === 'ar' ? 'وجّه بالماوس أو الأسهم ثم Space تسديد أو Q باور شوت!' : 'Aim & press Space (Shoot) or Q (Power Shot)!',
        'info',
        2.6
      );
    };

    const launchSetPieceStrike = (taker: FieldActor, isPower: boolean, aimYaw: number, aimPitch: number) => {
      if (!setPiece) return;
      const attackingNegZ = setPiece.team === 'home';
      ball.x = setPiece.spotX;
      ball.y = 0.24;
      ball.z = setPiece.spotZ;
      let dirX = -Math.sin(aimYaw);
      let dirZ = -Math.cos(aimYaw);
      // Helpful aim assist on free kicks toward goal mouth so curling strikes find the corner!
      if (setPiece.kind === 'freekick' && attackingNegZ) {
        const toGoalAng = Math.atan2(-setPiece.spotX, -HALF_L - setPiece.spotZ);
        const curAng = Math.atan2(dirX, dirZ);
        let diff = toGoalAng - curAng;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) < 0.28) {
          const blended = curAng + diff * 0.28;
          dirX = Math.sin(blended);
          dirZ = Math.cos(blended);
        }
      }
      const clampedPitch = THREE.MathUtils.clamp(aimPitch, -0.05, 0.44);
      const spd =
        setPiece.kind === 'penalty'
          ? isPower ? 49 : 34
          : isPower ? 48 : 34;
      ball.vx = dirX * spd;
      ball.vz = dirZ * spd;
      // Realistic whip arc over the wall and dipping under the crossbar!
      ball.vy = setPiece.kind === 'penalty'
        ? Math.max(1.4, 2.3 + clampedPitch * 10.5)
        : Math.max(6.8, 7.9 + clampedPitch * 11.2);

      isPowerBall = isPower;
      if (isPower) {
        powerTrailTimer = 1.4;
        cameraShake = 0.34;
        powerShotCd = 5.5;
        if (soundRef.current) playPowerShotSound();
      } else {
        if (soundRef.current) playKickSound(0.95);
      }
      taker.kickTimer = 0.35;
      owner = null;
      pickCooldown = 0.55;
      lastTouchTeam = setPiece.team;
      lastPasser = null;
      lastShooter = attackingNegZ ? taker : null;
      setPiece.flightTimer = 2.8;
      setPiece.wallJumpTimer = 0.65;
      aimDots.forEach((d) => { d.visible = false; });
      phase = 'set_piece_flight';
    };

    const takeSetPieceTeammate = () => {
      if (!setPiece || setPiece.team !== 'home' || phase !== 'set_piece_choice') return;
      const mate =
        actors.find((a) => a.team === 'home' && !a.isUser && !a.isGk && !a.sentOff && (a.role === 'ST' || a.role === 'CAM' || a.role === 'RW')) ??
        actors.find((a) => a.team === 'home' && !a.isUser && !a.isGk && !a.sentOff) ??
        userActor;
      setPiece.taker = mate;
      setPiece.takerName = `${fixture.playerTeamShort} #${mate.number}`;
      const cornerX = (Math.random() < 0.5 ? -1 : 1) * (GOAL_HALF_W * (0.45 + Math.random() * 0.32));
      const dx = cornerX - setPiece.spotX;
      const dz = -HALF_L - setPiece.spotZ;
      const aimYaw = Math.atan2(-dx, -dz);
      const len = Math.max(1, Math.hypot(dx, dz));
      mate.x = setPiece.spotX - (dx / len) * 2.0;
      mate.z = setPiece.spotZ - (dz / len) * 2.0;
      mate.yaw = aimYaw;
      launchSetPieceStrike(mate, Math.random() < 0.35, aimYaw, setPiece.kind === 'penalty' ? 0.04 : 0.14);
      showToast(lang === 'ar' ? `اللاعب #${mate.number} يسدد!` : `#${mate.number} takes it!`, 'info', 1.6);
    };

    const executeOpponentSetPiece = () => {
      if (!setPiece || phase !== 'set_piece_choice') return;
      if (setPiece.team === 'home') {
        takeSetPieceTeammate();
        return;
      }
      const taker = setPiece.taker ?? actors.find((a) => a.team === 'away' && !a.isGk && !a.sentOff);
      if (!taker) {
        setPiece = null;
        phase = 'playing';
        return;
      }
      const spread = (Math.random() - 0.5) * (GOAL_HALF_W * (setPiece.kind === 'penalty' ? 1.55 : 1.75));
      const dx = spread - setPiece.spotX;
      const dz = HALF_L - setPiece.spotZ;
      const aimYaw = Math.atan2(-dx, -dz);
      taker.yaw = aimYaw;
      launchSetPieceStrike(taker, Math.random() < 0.25, aimYaw, setPiece.kind === 'penalty' ? 0.04 : 0.16);
      showToast(lang === 'ar' ? 'الخصم ينفذ التسديدة!' : 'Opponent shoots!', 'foul', 1.5);
    };

    const refAwardPenalty = (team: 'home' | 'away') => {
      if (!isReferee || phase === 'halftime' || phase === 'fulltime') return;
      callSetPiece('penalty', team, 0, team === 'home' ? -HALF_L + 11 : HALF_L - 11);
      showToast(
        lang === 'ar'
          ? `صفارة غش! بلنتي لـ ${team === 'home' ? fixture.playerTeamShort : fixture.opponentShort}! 😈`
          : `RIGGED PENALTY for ${team === 'home' ? fixture.playerTeamShort : fixture.opponentShort}! 😈`,
        'foul',
        2.5
      );
    };

    const refAwardFreeKick = (team: 'home' | 'away') => {
      if (!isReferee || phase === 'halftime' || phase === 'fulltime') return;
      callSetPiece('freekick', team, ball.x, ball.z);
      showToast(
        lang === 'ar'
          ? `فاول غش لـ ${team === 'home' ? fixture.playerTeamShort : fixture.opponentShort}!`
          : `RIGGED FREE KICK for ${team === 'home' ? fixture.playerTeamShort : fixture.opponentShort}!`,
        'foul',
        2.2
      );
    };

    const refBookClosest = (isRed: boolean) => {
      if (!isReferee) return;
      const lookX = -Math.sin(yaw);
      const lookZ = -Math.cos(yaw);
      let target: FieldActor | null = null;
      let bestScore = -999;
      for (const a of actors) {
        if (a.sentOff) continue;
        const dx = a.x - userActor.x;
        const dz = a.z - userActor.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 14) continue;
        const dot = dist > 0.1 ? (dx * lookX + dz * lookZ) / dist : 1;
        const score = dot * 3 - dist * 0.25;
        if (score > bestScore) {
          bestScore = score;
          target = a;
        }
      }
      if (!target) {
        showToast(lang === 'ar' ? 'اقترب من لاعب لإعطائه كرت!' : 'Get closer to card a player!', 'info', 1.2);
        return;
      }
      showCard(target, isRed, 'قرار حكم غشاش!', 'Crooked ref call!');
    };

    const refDecideGoal = (count: boolean) => {
      if (!refDecision || refDecision.kind !== 'goal' || phase !== 'ref_goal_decision') return;
      const dec = refDecision;
      refDecision = null;
      if (count) {
        if (dec.team === 'home') {
          teamScore += 1;
          phase = 'teammate_goal';
          phaseTimer = 2.3;
          lastScorerLabel = `${fixture.playerTeamShort} (${Math.ceil(elapsedMatch)}')`;
          spawnConfetti(ball.x, -HALF_L + 4);
        } else {
          oppScore += 1;
          phase = 'goal_conceded';
          phaseTimer = 2.3;
          lastScorerLabel = `${fixture.opponentShort} (${Math.ceil(elapsedMatch)}')`;
        }
        crowdCheerTimer = 3.8;
        if (soundRef.current) playGoalFanfare();
        showToast(lang === 'ar' ? 'الحكم احتسب الهدف! ✅' : 'GOAL COUNTED! ✅', 'goal', 2.2);
      } else {
        if (soundRef.current) playWhistleSound(true);
        ball.x = 0;
        ball.y = 0.24;
        ball.z = dec.team === 'home' ? -HALF_L + 10 : HALF_L - 10;
        ball.vx = 0;
        ball.vy = 0;
        ball.vz = 0;
        owner = null;
        pickCooldown = 0.6;
        phase = 'playing';
        showToast(lang === 'ar' ? 'تم إلغاء الهدف! قرار حكم غشاش 😂❌' : 'GOAL DISALLOWED! Crooked Ref! 😂❌', 'foul', 2.6);
      }
    };

    const refDecideFoul = (callIt: boolean) => {
      if (!refDecision || refDecision.kind !== 'foul' || phase !== 'ref_foul_decision') return;
      const dec = refDecision;
      refDecision = null;
      if (callIt) {
        callSetPiece(dec.foulKind ?? 'freekick', dec.team, dec.x, dec.z);
        showToast(lang === 'ar' ? 'تم احتساب الفاول! ✅' : 'FOUL CALLED! ✅', 'foul', 2.0);
      } else {
        if (soundRef.current) playWhistleSound(false);
        pickCooldown = 0.45;
        phase = 'playing';
        showToast(lang === 'ar' ? 'الحكم تجاهل الفاول — العب! 😂' : 'PLAY ON! Foul ignored! 😂', 'skill', 2.0);
      }
    };

    resetPositionsForKickoff('home');
    if (soundRef.current) playWhistleSound(false);

    // Controls
    const keys: Record<string, boolean> = {};
    let draggingLook = false;
    let lastMouseX = 0;
    let lastMouseY = 0;

    const findBestPassTarget = (): FieldActor | null => {
      const lookX = -Math.sin(yaw);
      const lookZ = -Math.cos(yaw);
      let best: FieldActor | null = null;
      let bestScore = -999;
      for (const a of actors) {
        if (a.team !== 'home' || a.isUser || a.sentOff) continue;
        const dx = a.x - userActor.x;
        const dz = a.z - userActor.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 3.5 || dist > 56) continue;
        const dot = (dx * lookX + dz * lookZ) / dist;
        if (dot < 0.25) continue;
        const score = dot * 3.2 - dist * 0.03 + (a.z < userActor.z ? 0.5 : 0);
        if (score > bestScore) {
          bestScore = score;
          best = a;
        }
      }
      return best;
    };

    const doReleaseShot = (powerNorm: number) => {
      if (phase === 'set_piece_aim' && setPiece) {
        launchSetPieceStrike(userActor, false, yaw, pitch);
        return;
      }
      if (owner !== userActor && Math.hypot(ball.x - userActor.x, ball.z - userActor.z) > 3.2) return;
      const p = THREE.MathUtils.clamp(powerNorm, 0.28, 1.0);
      owner = null;
      pickCooldown = 0.35;
      lastTouchTeam = 'home';
      lastPasser = null;
      lastShooter = userActor;
      isPowerBall = false;
      let dirX = -Math.sin(yaw);
      let dirZ = -Math.cos(yaw);

      // Gentle aim-assist when shooting toward the opponent goal mouth
      if (dirZ < -0.35 && userActor.z < 12) {
        const toCenterAngle = Math.atan2(-userActor.x, -HALF_L - userActor.z);
        const curAngle = Math.atan2(dirX, dirZ);
        let diff = toCenterAngle - curAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) < 0.32) {
          const blended = curAngle + diff * 0.35;
          dirX = Math.sin(blended);
          dirZ = Math.cos(blended);
        }
      }

      const shootPitch = THREE.MathUtils.clamp(pitch, -0.18, 0.55);
      const speed = 20 + p * 23;
      ball.vx = dirX * speed;
      ball.vz = dirZ * speed;
      ball.vy = Math.max(1.2, p * 5.8 + shootPitch * 8.2);
      userActor.kickTimer = 0.28;
      if (soundRef.current) playKickSound(p);
      showToast(lang === 'ar' ? 'تسديدة!' : 'SHOT!', 'info', 0.9);
    };

    const triggerPowerShot = () => {
      if (powerShotCd > 0 || powerWindupTimer > 0) return;
      if (phase === 'set_piece_aim' && setPiece) {
        powerFromSetPiece = true;
        powerWindupTimer = 0.36;
        if (soundRef.current) playPowerChargeSound();
        showToast(lang === 'ar' ? 'باور شوت! ⚡🔥' : 'POWER SHOT! ⚡🔥', 'skill', 1.1);
        return;
      }
      if (phase !== 'playing') return;
      if (owner !== userActor && Math.hypot(ball.x - userActor.x, ball.z - userActor.z) > 3.6) {
        showToast(lang === 'ar' ? 'اقترب من الكرة لتنفيذ الباور شوت!' : 'Get the ball for Power Shot!', 'info', 1.2);
        return;
      }
      powerFromSetPiece = false;
      powerWindupTimer = 0.36;
      chargingShot = false;
      shotPower = 0;
      if (soundRef.current) playPowerChargeSound();
      showToast(lang === 'ar' ? 'جاري شحن الباور شوت! 🔥' : 'CHARGING POWER SHOT! 🔥', 'skill', 0.9);
    };

    const releasePowerShot = () => {
      if (powerFromSetPiece && setPiece && phase === 'set_piece_aim') {
        launchSetPieceStrike(userActor, true, yaw, pitch);
        return;
      }
      if (owner !== userActor && Math.hypot(ball.x - userActor.x, ball.z - userActor.z) > 4.2) return;
      powerShotCd = 5.5;
      owner = null;
      pickCooldown = 0.45;
      lastTouchTeam = 'home';
      lastPasser = null;
      lastShooter = userActor;
      isPowerBall = true;
      powerTrailTimer = 1.45;
      cameraShake = 0.38;

      let dirX = -Math.sin(yaw);
      let dirZ = -Math.cos(yaw);
      if (dirZ < -0.35 && userActor.z < 18) {
        const toCenterAngle = Math.atan2(-userActor.x, -HALF_L - userActor.z);
        const curAngle = Math.atan2(dirX, dirZ);
        let diff = toCenterAngle - curAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) < 0.36) {
          const blended = curAngle + diff * 0.42;
          dirX = Math.sin(blended);
          dirZ = Math.cos(blended);
        }
      }
      const shootPitch = THREE.MathUtils.clamp(pitch, -0.14, 0.42);
      const speed = 56;
      ball.vx = dirX * speed;
      ball.vz = dirZ * speed;
      ball.vy = Math.max(2.6, 5.2 + shootPitch * 11.5);
      userActor.kickTimer = 0.38;
      if (soundRef.current) playPowerShotSound();
      showToast(lang === 'ar' ? 'باور شوت صاروخي! 🚀🔥' : 'ROCKET POWER SHOT! 🚀🔥', 'goal', 1.4);
    };

    const doPassOrCall = () => {
      if (phase !== 'playing') return;
      if (owner === userActor) {
        const target = findBestPassTarget();
        if (!target) {
          // Simple forward knock
          owner = null;
          pickCooldown = 0.32;
          ball.vx = -Math.sin(yaw) * 18;
          ball.vz = -Math.cos(yaw) * 18;
          ball.vy = 0.6;
          if (soundRef.current) playPassSound();
          return;
        }
        const dx = target.x - userActor.x;
        const dz = target.z - userActor.z;
        const dist = Math.hypot(dx, dz);
        const speed = THREE.MathUtils.clamp(dist * 0.95 + 8, 13, 27);
        owner = null;
        pickCooldown = 0.35;
        ball.vx = (dx / dist) * speed;
        ball.vz = (dz / dist) * speed;
        ball.vy = dist > 22 ? 4.2 : 0.4;
        lastTouchTeam = 'home';
        lastPasser = userActor;
        lastUserPassAt = elapsedMatch;
        userActor.kickTimer = 0.22;
        if (soundRef.current) playPassSound();
        showToast(lang === 'ar' ? `تمريرة إلى #${target.number}` : `Pass to #${target.number}`, 'info', 0.9);
      } else if (owner && owner.team === 'home') {
        // Call for ball!
        const caller = owner;
        const dx = userActor.x - caller.x;
        const dz = userActor.z - caller.z;
        const dist = Math.max(1, Math.hypot(dx, dz));
        owner = null;
        pickCooldown = 0.25;
        const speed = THREE.MathUtils.clamp(dist * 0.95 + 7, 13, 26);
        ball.vx = (dx / dist) * speed;
        ball.vz = (dz / dist) * speed;
        ball.vy = dist > 24 ? 3.5 : 0.35;
        lastTouchTeam = 'home';
        if (soundRef.current) playPassSound();
        showToast(lang === 'ar' ? 'الكرة في طريقها إليك!' : 'Ball coming!', 'info', 1.0);
      }
    };

    const doDribbleSkill = () => {
      if (phase !== 'playing' || dribbleCd > 0) return;
      dribbleCd = 2.2;
      dribbleActiveTimer = 0.42;
      dribbleDir = -dribbleDir;
      if (soundRef.current) playDribbleSound();

      // Burst forward & slightly lateral
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      const rx = Math.cos(yaw);
      const rz = -Math.sin(yaw);
      userActor.vx = fx * 15 + rx * dribbleDir * 6.5;
      userActor.vz = fz * 15 + rz * dribbleDir * 6.5;

      // Stun nearby opponents (ankle breaker!)
      let beatCount = 0;
      for (const opp of actors) {
        if (opp.team !== 'away' || opp.isGk || opp.sentOff) continue;
        const d = Math.hypot(opp.x - userActor.x, opp.z - userActor.z);
        if (d < 5.6) {
          opp.stunTimer = 1.9;
          beatCount++;
        }
      }
      if (beatCount > 0) {
        myDribbles += beatCount;
        showToast(lang === 'ar' ? 'مراوغة رائعة! 🔥' : 'ANKLE BREAKER! 🔥', 'skill', 1.5);
      } else {
        showToast(lang === 'ar' ? 'مراوغة / تخطي!' : 'Skill Move!', 'skill', 0.9);
      }
    };

    const doSlideTackle = () => {
      if (phase !== 'playing' || slideCd > 0) return;
      slideCd = 2.4;
      slideActiveTimer = 0.56;
      slideHitBall = false;
      slideHitVictim = false;
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      userActor.vx = fx * 17.5;
      userActor.vz = fz * 17.5;
      if (soundRef.current) playSlideSound();
      showToast(lang === 'ar' ? 'زحلقة! 💨' : 'Slide Tackle!', 'info', 0.9);
    };

    const doSlapPlayer = () => {
      if (phase !== 'playing' || slapCd > 0) return;
      if (!isReferee && owner === userActor) {
        showToast(lang === 'ar' ? 'الكف فقط عندما لا تكون الكرة معك!' : 'Slap works without the ball!', 'info', 1.2);
        return;
      }
      slapCd = isReferee ? 0.55 : 1.0;
      slapRecoil = 0.26;
      // Find closest player (ANY opponent OR teammate! In Referee mode, ANY of the 22 players!)
      let victim: FieldActor | null = null;
      let bestDist = 5.4;
      for (const a of actors) {
        if (a.isUser || a.sentOff) continue;
        const d = Math.hypot(a.x - userActor.x, a.z - userActor.z);
        if (d < bestDist) {
          bestDist = d;
          victim = a;
        }
      }
      if (!victim) {
        if (soundRef.current) playDribbleSound();
        showToast(lang === 'ar' ? 'اقترب من لاعب لإعطائه كفاً!' : 'Get closer to slap someone!', 'info', 1.1);
        return;
      }

      if (soundRef.current) playSlapSound();
      // Hilarious rolling tumble across the grass — NO foul, NO card! (Fouls only come from slide tackles!)
      const dx = victim.x - userActor.x;
      const dz = victim.z - userActor.z;
      const dist = Math.max(0.2, Math.hypot(dx, dz));
      victim.vx = (dx / dist) * 14.2;
      victim.vz = (dz / dist) * 14.2;
      victim.flopTimer = 5.6;
      victim.flopAge = 0;
      victim.flopSide = Math.random() < 0.5 ? 1 : -1;
      if (owner === victim) owner = null;
      showToast(
        lang === 'ar'
          ? `طاااخ! #${victim.number} يتدحرج على الأرض! 😂`
          : `SMACK! #${victim.number} rolling across the pitch! 😂`,
        'skill',
        2.0
      );
    };

    const finishMatch = () => {
      if (finishOnceRef.current) return;
      finishOnceRef.current = true;
      phase = 'fulltime';
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      if (soundRef.current) playWhistleSound(true);
      const winBonus = teamScore > oppScore ? 0.7 : teamScore === oppScore ? 0.1 : -0.6;
      const cardPenalty = myRed ? -1.8 : myYellows * -0.35;
      const rating = Number(
        THREE.MathUtils.clamp(6.1 + myGoals * 1.2 + myAssists * 0.8 + myDribbles * 0.25 + winBonus + cardPenalty, 3.8, 10).toFixed(1)
      );
      onFinishRef.current({
        teamScore,
        oppScore,
        goals: myGoals,
        assists: myAssists,
        dribbles: myDribbles,
        rating,
      });
    };

    const skipRestMatch = () => {
      if (finishOnceRef.current) return;
      // Quickly simulate remaining minutes
      const remFrac = Math.max(0, 1 - elapsedMatch / MATCH_REAL_SECONDS);
      const edge = (fixture.playerTeamRating - fixture.opponentRating) / 14;
      const addFor = Math.random() < (0.45 + edge * 0.25) * remFrac * 2 ? 1 : 0;
      const addAgainst = Math.random() < (0.4 - edge * 0.25 + (myRed ? 0.22 : 0)) * remFrac * 2 ? 1 : 0;
      teamScore += addFor;
      oppScore += addAgainst;
      if (addFor > 0 && !myRed && Math.random() < 0.5) myGoals += 1;
      finishMatch();
    };

    const startSecondHalf = () => {
      if (phase !== 'halftime') return;
      half = 2;
      resetPositionsForKickoff('away');
      phase = 'playing';
      if (soundRef.current) playWhistleSound(false);
      showToast(lang === 'ar' ? 'انطلاق الشوط الثاني!' : '2nd Half Kick-Off!', 'info', 1.8);
    };

    // Dedicated Goalkeeper actions: Catch, Parry/Fly Away, Dive Left/Right, Long Punt (rare GK Goal!)
    const gkCatchBall = () => {
      if (!isUserGk || phase !== 'playing') return;
      if (owner === userActor) {
        showToast(lang === 'ar' ? 'الكرة في يدك — اضغط Space لتسديدها بعيداً!' : 'You hold the ball — Press Space to punt!', 'info', 1.1);
        return;
      }
      const dist = Math.hypot(ball.x - userActor.x, ball.z - userActor.z);
      if (dist < 6.8 && ball.y < GOAL_H + 1.4) {
        owner = userActor;
        ball.vx = 0;
        ball.vy = 0;
        ball.vz = 0;
        isPowerBall = false;
        pickCooldown = 0.5;
        lastTouchTeam = 'home';
        mySaves += 1;
        if (soundRef.current) playSaveSound();
        showToast(lang === 'ar' ? 'مسكت الكرة ببراعة! 🧤✅' : 'CLEAN CATCH! 🧤✅', 'save', 1.6);
      } else {
        showToast(lang === 'ar' ? 'انتظر اقتراب الكرة من مرماك!' : 'Wait for the ball to get closer!', 'info', 1.0);
      }
    };

    const gkParryBall = () => {
      if (!isUserGk || phase !== 'playing') return;
      const dist = Math.hypot(ball.x - userActor.x, ball.z - userActor.z);
      if (dist < 8.0 && ball.y < GOAL_H + 1.9) {
        owner = null;
        pickCooldown = 0.45;
        isPowerBall = false;
        const side = ball.x >= userActor.x ? 1 : -1;
        ball.vx = side * (12 + Math.random() * 6);
        ball.vy = 6.5;
        ball.vz = -(24 + Math.random() * 7);
        mySaves += 1;
        cameraShake = 0.22;
        if (soundRef.current) playSaveSound();
        showToast(lang === 'ar' ? 'طيرت الكرة بعيداً! ✋💥' : 'PARRIED AWAY! ✋💥', 'save', 1.6);
      } else {
        gkDiveAction(ball.x >= userActor.x ? 1 : -1);
      }
    };

    const gkDiveAction = (dir: -1 | 1) => {
      if (!isUserGk || phase !== 'playing' || gkDiveTimer > 0) return;
      gkDiveTimer = 0.44;
      gkDiveDir = dir;
      userActor.vx = dir * 18.5;
      userActor.vz = 0;
      const dist = Math.hypot(ball.x - userActor.x, ball.z - userActor.z);
      if (dist < 8.2 && ball.y < GOAL_H + 1.6) {
        owner = null;
        pickCooldown = 0.45;
        isPowerBall = false;
        ball.vx = dir * 14;
        ball.vy = 5.4;
        ball.vz = -22;
        mySaves += 1;
        cameraShake = 0.2;
        if (soundRef.current) playSaveSound();
        showToast(lang === 'ar' ? 'تصدّي طائر خرافي! 🦅🧤' : 'FLYING DIVE SAVE! 🦅🧤', 'save', 1.7);
      }
    };

    const gkPuntKick = () => {
      if (!isUserGk || phase !== 'playing') return;
      if (owner !== userActor && Math.hypot(ball.x - userActor.x, ball.z - userActor.z) > 5.0) {
        showToast(lang === 'ar' ? 'امسك الكرة أولاً ثم شت من بعيد!' : 'Catch the ball first to punt!', 'info', 1.2);
        return;
      }
      owner = null;
      pickCooldown = 0.6;
      lastTouchTeam = 'home';
      lastPasser = userActor;
      lastShooter = userActor;
      lastUserPassAt = elapsedMatch;
      userActor.kickTimer = 0.34;
      cameraShake = 0.34;

      // Rare magical GK goal from across the entire stadium (~13% chance if aiming forward)!
      const isRareGoalShot = Math.random() < 0.13;
      if (isRareGoalShot) {
        isPowerBall = true;
        powerTrailTimer = 2.6;
        const targetX = (Math.random() - 0.5) * (GOAL_HALF_W * 1.1);
        const dx = targetX - ball.x;
        const dz = -HALF_L - ball.z;
        const flightTime = 2.2;
        ball.vx = dx / flightTime;
        ball.vz = dz / flightTime;
        ball.vy = 16.5; // soaring parabolic arc OVER the enemy keeper!
        if (soundRef.current) playPowerShotSound();
        showToast(lang === 'ar' ? 'تسديدة صاروخية نادرة من الحارس!! 🚀⚽' : 'RARE GK ROCKET GOAL ATTEMPT!! 🚀⚽', 'skill', 2.4);
      } else {
        isPowerBall = false;
        const dirX = -Math.sin(yaw);
        const dirZ = Math.min(-0.65, -Math.cos(yaw));
        const len = Math.hypot(dirX, dirZ);
        ball.vx = (dirX / len) * 38;
        ball.vz = (dirZ / len) * 38;
        ball.vy = 11.2;
        if (soundRef.current) playKickSound(0.95);
        showToast(lang === 'ar' ? 'ركلة مرمى طويلة!' : 'LONG GOAL KICK!', 'info', 1.3);
      }
    };

    actionsRef.current = {
      shootTap: () => {
        if (isUserGk && phase === 'playing') { gkPuntKick(); return; }
        if (phase === 'playing' || phase === 'set_piece_aim') doReleaseShot(0.78);
      },
      triggerPowerShot,
      passOrCall: () => {
        if (isUserGk && phase === 'playing') { gkCatchBall(); return; }
        doPassOrCall();
      },
      triggerDribble: doDribbleSkill,
      triggerSlide: doSlideTackle,
      triggerSlap: doSlapPlayer,
      gkCatch: gkCatchBall,
      gkParry: gkParryBall,
      gkDive: gkDiveAction,
      gkPunt: gkPuntKick,
      takeSetPieceSelf: startUserSetPieceAim,
      takeSetPieceTeammate,
      executeOpponentSetPiece,
      shootSetPiece: (isPower) => {
        if (phase === 'set_piece_aim' && setPiece) {
          if (isPower) triggerPowerShot();
          else launchSetPieceStrike(userActor, false, yaw, pitch);
        }
      },
      refAwardPenalty,
      refAwardFreeKick,
      refBookClosest,
      refDecideGoal,
      refDecideFoul,
      startSecondHalf,
      toggleCamera: () => {
        cameraMode = cameraMode === 'fp' ? 'tp' : 'fp';
      },
      celebrate: (style) => {
        celebrationStyle = style;
        celebrationTime = 0;
        if (soundRef.current) playCrowdRoar();
      },
      continueAfterGoal: () => {
        if (phase === 'celebrating' || phase === 'goal_conceded' || phase === 'teammate_goal') {
          resetPositionsForKickoff(phase === 'goal_conceded' ? 'home' : 'away');
          phase = 'playing';
          if (soundRef.current) playWhistleSound(false);
        }
      },
      skipRest: skipRestMatch,
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      keys[code] = true;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();

      if (phase === 'halftime') {
        if (code === 'Space' || code === 'Enter') startSecondHalf();
        return;
      }

      if (phase === 'celebrating') {
        if (code === 'Digit1') actionsRef.current.celebrate('siuuu');
        if (code === 'Digit2') actionsRef.current.celebrate('slide');
        if (code === 'Digit3') actionsRef.current.celebrate('roar');
        if (code === 'Digit4') actionsRef.current.celebrate('flip');
        if (code === 'Space' || code === 'Enter') actionsRef.current.continueAfterGoal();
        return;
      }

      if (phase === 'set_piece_aim') {
        if (code === 'Space' || code === 'Enter') {
          if (!e.repeat) doReleaseShot(0.85);
          return;
        }
        if (code === 'KeyQ' && !e.repeat) {
          triggerPowerShot();
          return;
        }
        return;
      }

      if (isReferee && phase === 'playing' && !e.repeat) {
        if (code === 'Digit1') { refAwardPenalty('home'); return; }
        if (code === 'Digit2') { refAwardPenalty('away'); return; }
        if (code === 'Digit3') { refAwardFreeKick('home'); return; }
        if (code === 'Digit4') { refAwardFreeKick('away'); return; }
        if (code === 'KeyY') { refBookClosest(false); return; }
        if (code === 'KeyU') { refBookClosest(true); return; }
      }

      if (isUserGk && phase === 'playing' && !e.repeat) {
        if (code === 'KeyE') { gkCatchBall(); return; }
        if (code === 'KeyF' || code === 'KeyQ') { gkParryBall(); return; }
        if (code === 'KeyZ') { gkDiveAction(-1); return; }
        if (code === 'KeyC') { gkDiveAction(1); return; }
        if (code === 'Space') { gkPuntKick(); return; }
      }

      if (code === 'Space' && !e.repeat && phase === 'playing' && !isReferee && !isUserGk) {
        chargingShot = true;
        shotPower = 0.25;
      }
      if (code === 'KeyQ' && !e.repeat && !isReferee && !isUserGk) {
        triggerPowerShot();
      }
      if ((code === 'KeyE' || code === 'KeyR') && !e.repeat && !isReferee && !isUserGk) {
        doPassOrCall();
      }
      if (code === 'KeyF' && !e.repeat && !isReferee && !isUserGk) {
        doDribbleSkill();
      }
      if (code === 'KeyT' && !e.repeat) {
        doSlideTackle();
      }
      if ((code === 'KeyG' || code === 'KeyV') && !e.repeat) {
        doSlapPlayer();
      }
      if (code === 'KeyC' && !e.repeat && !isUserGk) {
        cameraMode = cameraMode === 'fp' ? 'tp' : 'fp';
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
      if (e.code === 'Space' && chargingShot) {
        chargingShot = false;
        doReleaseShot(shotPower);
        shotPower = 0;
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (phase !== 'playing' && phase !== 'set_piece_aim') return;
      if (e.button === 0) {
        draggingLook = true;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        if (phase === 'playing' && owner === userActor) {
          chargingShot = true;
          shotPower = 0.28;
        }
        // Optional pointer lock if user clicks canvas directly while roaming off-ball
        if (phase === 'playing' && document.pointerLockElement !== renderer.domElement && owner !== userActor) {
          renderer.domElement.requestPointerLock?.();
        }
      } else if (e.button === 2 && phase === 'playing') {
        doPassOrCall();
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        draggingLook = false;
        if (chargingShot) {
          chargingShot = false;
          doReleaseShot(shotPower);
          shotPower = 0;
        }
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement === renderer.domElement) {
        yaw -= e.movementX * 0.0028;
        pitch = THREE.MathUtils.clamp(pitch - e.movementY * 0.0028, -0.88, 1.15);
      } else if (draggingLook) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        yaw -= dx * 0.0052;
        pitch = THREE.MathUtils.clamp(pitch - dy * 0.0042, -0.88, 1.15);
      }
    };

    const onPointerLockChange = () => {
      pointerLocked = document.pointerLockElement === renderer.domElement;
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('pointerlockchange', onPointerLockChange);

    // Draw crisp 2D 11v11 tactical radar
    const drawRadar = () => {
      const rc = radarRef.current;
      if (!rc) return;
      const g = rc.getContext('2d');
      if (!g) return;
      const w = rc.width;
      const h = rc.height;
      g.clearRect(0, 0, w, h);
      g.fillStyle = 'rgba(15, 38, 22, 0.88)';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,0.45)';
      g.lineWidth = 1.5;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.beginPath();
      g.moveTo(4, h / 2);
      g.lineTo(w - 4, h / 2);
      g.stroke();
      g.beginPath();
      g.arc(w / 2, h / 2, 12, 0, Math.PI * 2);
      g.stroke();

      const mapX = (px: number) => 4 + ((px + HALF_W) / PITCH_W) * (w - 8);
      const mapY = (pz: number) => 4 + ((pz + HALF_L) / PITCH_L) * (h - 8);

      // View cone for user
      const ux = mapX(userActor.x);
      const uy = mapY(userActor.z);
      g.fillStyle = 'rgba(250, 204, 21, 0.22)';
      g.beginPath();
      g.moveTo(ux, uy);
      const ang = Math.atan2(-Math.cos(yaw), -Math.sin(yaw));
      g.arc(ux, uy, 24, ang - 0.45, ang + 0.45);
      g.closePath();
      g.fill();

      actors.forEach((a) => {
        if (a.sentOff) return;
        const ax = mapX(a.x);
        const ay = mapY(a.z);
        g.beginPath();
        g.arc(ax, ay, a.isUser ? 5 : 3.4, 0, Math.PI * 2);
        g.fillStyle = a.isUser
          ? '#facc15'
          : a.team === 'home'
            ? fixture.playerPrimary
            : fixture.opponentPrimary;
        g.fill();
        g.strokeStyle = '#0f172a';
        g.lineWidth = 1;
        g.stroke();
      });

      // Ball
      g.beginPath();
      g.arc(mapX(ball.x), mapY(ball.z), 2.8, 0, Math.PI * 2);
      g.fillStyle = '#ffffff';
      g.fill();
    };

    const clock = new THREE.Clock();
    let frameId = 0;
    let hudTimer = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());

      if (toastTimer > 0) toastTimer = Math.max(0, toastTimer - dt);
      if (dribbleCd > 0) dribbleCd = Math.max(0, dribbleCd - dt);
      if (dribbleActiveTimer > 0) dribbleActiveTimer = Math.max(0, dribbleActiveTimer - dt);
      if (slideCd > 0) slideCd = Math.max(0, slideCd - dt);
      if (slideActiveTimer > 0) slideActiveTimer = Math.max(0, slideActiveTimer - dt);
      if (slapCd > 0) slapCd = Math.max(0, slapCd - dt);
      if (slapRecoil > 0) slapRecoil = Math.max(0, slapRecoil - dt);
      if (powerShotCd > 0) powerShotCd = Math.max(0, powerShotCd - dt);
      if (powerTrailTimer > 0) powerTrailTimer = Math.max(0, powerTrailTimer - dt);
      if (cameraShake > 0) cameraShake = Math.max(0, cameraShake - dt);
      if (aiTackleCooldown > 0) aiTackleCooldown = Math.max(0, aiTackleCooldown - dt);
      if (userKnockedTimer > 0) userKnockedTimer = Math.max(0, userKnockedTimer - dt);
      if (crowdCheerTimer > 0) crowdCheerTimer = Math.max(0, crowdCheerTimer - dt);
      if (cardBannerTimer > 0) {
        cardBannerTimer = Math.max(0, cardBannerTimer - dt);
        if (cardBannerTimer === 0) cardBanner = null;
      }
      if (pickCooldown > 0) pickCooldown = Math.max(0, pickCooldown - dt);

      // Gentle drifting clouds & lively crowd bounce (erupts on goals!)
      const nowT = performance.now() * 0.001;
      for (let i = 0; i < clouds.length; i++) {
        clouds[i].position.x += dt * (0.45 + (i % 3) * 0.15);
        if (clouds[i].position.x > 165) clouds[i].position.x = -165;
      }
      crowd.position.y = crowdCheerTimer > 0 ? Math.abs(Math.sin(nowT * 11)) * 0.9 : Math.sin(nowT * 2.1) * 0.08;

      if (powerWindupTimer > 0) {
        powerWindupTimer -= dt;
        if (powerWindupTimer <= 0) {
          powerWindupTimer = 0;
          releasePowerShot();
        }
      }

      if (chargingShot && phase === 'playing') {
        shotPower = Math.min(1, shotPower + dt * 1.15);
      }

      if (pendingFoul && phase === 'playing') {
        pendingFoul.timer -= dt;
        if (pendingFoul.timer <= 0) {
          const pf = pendingFoul;
          pendingFoul = null;
          if (isReferee) {
            refDecision = {
              kind: 'foul',
              team: pf.team,
              foulKind: pf.kind,
              x: pf.x,
              z: pf.z,
              offender: pf.offender,
              label:
                pf.kind === 'penalty'
                  ? lang === 'ar'
                    ? `تدخل داخل منطقة الجزاء! هل تحتسب بلنتي لـ ${pf.team === 'home' ? fixture.playerTeamShort : fixture.opponentShort}؟`
                    : `Box tackle! Call Penalty for ${pf.team === 'home' ? fixture.playerTeamShort : fixture.opponentShort}?`
                  : lang === 'ar'
                    ? `تدخل قوي! هل تحتسب فاول لـ ${pf.team === 'home' ? fixture.playerTeamShort : fixture.opponentShort}؟`
                    : `Hard tackle! Call Free Kick for ${pf.team === 'home' ? fixture.playerTeamShort : fixture.opponentShort}?`,
            };
            phase = 'ref_foul_decision';
            if (soundRef.current) playWhistleSound(true);
          } else {
            callSetPiece(pf.kind, pf.team, pf.x, pf.z);
          }
        }
      }

      if (phase === 'kickoff') {
        phaseTimer -= dt;
        if (phaseTimer <= 0) phase = 'playing';
      } else if (phase === 'ref_goal_decision' || phase === 'ref_foul_decision') {
        // Frozen awaiting the Crooked Referee's ruling!
      } else if (phase === 'set_piece_choice') {
        if (setPiece && (setPiece.team === 'away' || isReferee)) {
          setPiece.waitTimer -= dt;
          if (setPiece.waitTimer <= 0) {
            executeOpponentSetPiece();
          }
        }
      } else if (phase === 'set_piece_aim') {
        if (keys['KeyJ'] || keys['KeyZ'] || keys['KeyA'] || keys['ArrowLeft']) yaw += dt * 1.1;
        if (keys['KeyL'] || keys['KeyX'] || keys['KeyD'] || keys['ArrowRight']) yaw -= dt * 1.1;
        if (keys['KeyI'] || keys['KeyW'] || keys['ArrowUp']) pitch = THREE.MathUtils.clamp(pitch + dt * 0.72, -0.35, 0.55);
        if (keys['KeyK'] || keys['KeyS'] || keys['ArrowDown']) pitch = THREE.MathUtils.clamp(pitch - dt * 0.72, -0.35, 0.55);
      } else if (phase === 'set_piece_flight') {
        if (setPiece) {
          setPiece.flightTimer -= dt;
          if (setPiece.wallJumpTimer > 0) setPiece.wallJumpTimer = Math.max(0, setPiece.wallJumpTimer - dt);
        }
        // Keep defenders/GKs active to save or block!
        const defTeam = setPiece?.team === 'home' ? 'away' : 'home';
        const defGk = actors.find((a) => a.team === defTeam && a.isGk);
        if (defGk) {
          const gkSkill = defTeam === 'home' ? homeGkSkill : oppGkSkill;
          const targetX = THREE.MathUtils.clamp(ball.x * 0.92, -GOAL_HALF_W + 0.4, GOAL_HALF_W - 0.4);
          const gkSpd = isPowerBall ? 4.2 + gkSkill * 3.8 : 5.8 + gkSkill * 5.2;
          defGk.vx = THREE.MathUtils.clamp((targetX - defGk.x) * 4.2, -gkSpd, gkSpd);
          defGk.x += defGk.vx * dt;
          defGk.diveOffset = THREE.MathUtils.damp(defGk.diveOffset, Math.abs(defGk.vx) > 2.5 ? Math.sign(defGk.vx) * 0.55 : 0, 7, dt);
          if (Math.abs(ball.z - defGk.z) < 1.35 && Math.abs(ball.x - defGk.x) < 1.05 + gkSkill * 0.55 && ball.y < GOAL_H + 0.15) {
            const incomingSpd = Math.hypot(ball.vx, ball.vz);
            const saveChance = gkSkill * (isPowerBall ? 0.28 : 0.62);
            if (incomingSpd > 8 && Math.random() < saveChance) {
              ball.vz = -ball.vz * 0.48;
              ball.vx += (Math.random() - 0.5) * 9;
              ball.vy = 2.6;
              isPowerBall = false;
              pickCooldown = 0.25;
              defGk.diveOffset = Math.sign(ball.x - defGk.x || 1) * 0.72;
              if (soundRef.current) playKickSound(0.75);
              showToast(lang === 'ar' ? 'تصدي خرافي من الحارس!' : 'HUGE SAVE!', 'save', 1.6);
            }
          }
        }
        // Tighter, realistic wall block check on free kicks (shots aimed over/around go IN!)
        if (setPiece && setPiece.kind === 'freekick') {
          for (const w of setPiece.wallActors) {
            if (Math.hypot(ball.x - w.x, ball.z - w.z) < 0.56 && ball.y < 1.85) {
              ball.vz = -ball.vz * 0.42;
              ball.vx += (Math.random() - 0.5) * 5;
              ball.vy = 2.1;
              isPowerBall = false;
              if (soundRef.current) playKickSound(0.5);
              showToast(lang === 'ar' ? 'ارتطمت بالحائط البشري!' : 'Blocked by the wall!', 'info', 1.2);
              break;
            }
          }
        }
        // Free ball flight physics (realistic whip-dip over the wall!)
        ball.vy -= (isPowerBall ? 18.2 : 16.2) * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.z += ball.vz * dt;
        if (ball.y < 0.24) {
          ball.y = 0.24;
          if (Math.abs(ball.vy) > 1.8) ball.vy = -ball.vy * 0.52;
          else ball.vy = 0;
          ball.vx *= Math.pow(0.32, dt);
          ball.vz *= Math.pow(0.32, dt);
          isPowerBall = false;
        }
        if (Math.abs(ball.x) > HALF_W) {
          ball.x = Math.sign(ball.x) * HALF_W;
          ball.vx = -ball.vx * 0.6;
        }
        // Check goals
        if (ball.z < -HALF_L) {
          if (Math.abs(ball.x) < GOAL_HALF_W - 0.12 && ball.y < GOAL_H) {
            if (isReferee) {
              refDecision = {
                kind: 'goal',
                team: 'home',
                x: ball.x,
                z: -HALF_L,
                label: lang === 'ar' ? `هدف لـ ${fixture.playerTeamShort}! هل تحتسبه؟` : `Goal for ${fixture.playerTeamShort}! Count it?`,
              };
              phase = 'ref_goal_decision';
              if (soundRef.current) playWhistleSound(true);
            } else {
              teamScore += 1;
              crowdCheerTimer = 4.2;
              const isUserGoal = lastShooter === userActor;
              if (isUserGoal) {
                myGoals += 1;
                phase = 'celebrating';
                phaseTimer = 4.6;
                celebrationTime = 0;
                celebrationStyle = 'siuuu';
                lastScorerLabel = `${playerName} (${Math.ceil(elapsedMatch)}')`;
                spawnConfetti(userActor.x, userActor.z);
                if (soundRef.current) playGoalFanfare();
                showToast(
                  setPiece?.kind === 'penalty'
                    ? lang === 'ar' ? 'هدف من ركلة جزاء! اختر احتفاليتك!' : 'PENALTY GOAL! Celebrate!'
                    : lang === 'ar' ? 'هدف عالمي من ركلة حرة!' : 'WHAT A FREE KICK GOAL!',
                  'goal',
                  4.2
                );
              } else {
                phase = 'teammate_goal';
                phaseTimer = 2.6;
                lastScorerLabel = `${setPiece?.takerName ?? fixture.playerTeamShort} (${Math.ceil(elapsedMatch)}')`;
                spawnConfetti(ball.x, -HALF_L + 4);
                if (soundRef.current) playCrowdRoar();
                showToast(lang === 'ar' ? 'هدف من زميلك!' : 'TEAMMATE SCORES!', 'goal', 2.4);
              }
            }
            setPiece = null;
          } else if (Math.abs(Math.abs(ball.x) - GOAL_HALF_W) < 0.45 && ball.y < GOAL_H + 0.3) {
            ball.z = -HALF_L + 0.25;
            ball.vz = -ball.vz * 0.65;
            isPowerBall = false;
            if (soundRef.current) playPostClang();
            showToast(lang === 'ar' ? 'في القائم!!' : 'OFF THE POST!!', 'info', 1.2);
          } else {
            ball.z = -HALF_L + 0.5;
            ball.vz = -ball.vz * 0.42;
            isPowerBall = false;
          }
        } else if (ball.z > HALF_L) {
          if (Math.abs(ball.x) < GOAL_HALF_W - 0.12 && ball.y < GOAL_H) {
            if (isReferee) {
              refDecision = {
                kind: 'goal',
                team: 'away',
                x: ball.x,
                z: HALF_L,
                label: lang === 'ar' ? `هدف لـ ${fixture.opponentShort}! هل تحتسبه؟` : `Goal for ${fixture.opponentShort}! Count it?`,
              };
              phase = 'ref_goal_decision';
              if (soundRef.current) playWhistleSound(true);
            } else {
              oppScore += 1;
              crowdCheerTimer = 3.2;
              phase = 'goal_conceded';
              phaseTimer = 2.5;
              lastScorerLabel = `${setPiece?.takerName ?? fixture.opponentShort} (${Math.ceil(elapsedMatch)}')`;
              if (soundRef.current) playWhistleSound(false);
              showToast(lang === 'ar' ? 'هدف للخصم من ركلة ثابتة!' : 'Opponent Scored Set Piece!', 'info', 2.2);
            }
            setPiece = null;
          } else {
            ball.z = HALF_L - 0.5;
            ball.vz = -ball.vz * 0.42;
            isPowerBall = false;
          }
        }
        if (phase === 'set_piece_flight' && (!setPiece || setPiece.flightTimer <= 0)) {
          setPiece = null;
          phase = 'playing';
        }
      } else if (phase === 'red_card') {
        phaseTimer -= dt;
        if (phaseTimer <= 0) skipRestMatch();
      } else if (phase === 'halftime') {
        // Frozen waiting for player to start 2nd half!
      } else if (phase === 'celebrating' || phase === 'goal_conceded' || phase === 'teammate_goal') {
        phaseTimer -= dt;
        celebrationTime += dt;
        if (confetti.visible) {
          for (let i = 0; i < confettiCount; i++) {
            confVel[i].y -= 9.5 * dt;
            confPos[i].addScaledVector(confVel[i], dt);
            dummy.position.copy(confPos[i]);
            dummy.rotation.set(celebrationTime * 4 + i, celebrationTime * 3 + i, 0);
            dummy.scale.setScalar(1);
            dummy.updateMatrix();
            confetti.setMatrixAt(i, dummy.matrix);
          }
          confetti.instanceMatrix.needsUpdate = true;
        }
        if (phaseTimer <= 0) {
          resetPositionsForKickoff(phase === 'goal_conceded' ? 'home' : 'away');
          phase = 'playing';
          if (soundRef.current) playWhistleSound(false);
        }
      } else if (phase === 'playing') {
        elapsedMatch += dt;
        if (!halftimeDone && elapsedMatch >= 45) {
          halftimeDone = true;
          elapsedMatch = 45;
          phase = 'halftime';
          if (soundRef.current) playWhistleSound(true);
          if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
          showToast(lang === 'ar' ? 'نهاية الشوط الأول!' : 'Half-Time!', 'info', 2.4);
        } else if (elapsedMatch >= MATCH_REAL_SECONDS) {
          finishMatch();
        }

        // Keyboard camera look (J/L turn left-right, I/K look up-down!)
        if (keys['KeyJ'] || keys['KeyZ']) yaw += dt * 2.1;
        if (keys['KeyL'] || keys['KeyX']) yaw -= dt * 2.1;
        if (keys['KeyI']) pitch = THREE.MathUtils.clamp(pitch + dt * 1.5, -0.88, 1.15);
        if (keys['KeyK']) pitch = THREE.MathUtils.clamp(pitch - dt * 1.5, -0.88, 1.15);

        // Player Movement
        const forward = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
        const strafe = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
        const sprinting = Boolean((keys['ShiftLeft'] || keys['ShiftRight']) && stamina > 8 && (forward !== 0 || strafe !== 0));
        if (sprinting) stamina = Math.max(0, stamina - dt * 28);
        else stamina = Math.min(100, stamina + dt * 20);

        const moveSpeed = userSpeedBase * (sprinting ? 1.32 : 1) * (owner === userActor ? 0.94 : 1);
        const fx = -Math.sin(yaw);
        const fz = -Math.cos(yaw);
        const rx = Math.cos(yaw);
        const rz = -Math.sin(yaw);

        if (gkDiveTimer > 0) {
          gkDiveTimer = Math.max(0, gkDiveTimer - dt);
          userActor.vx *= Math.pow(0.25, dt);
          userActor.x = THREE.MathUtils.clamp(userActor.x + userActor.vx * dt, -GOAL_HALF_W - 4, GOAL_HALF_W + 4);
        }

        if (slideActiveTimer > 0) {
          // Friction slowdown during slide tackle
          userActor.vx *= Math.pow(0.28, dt);
          userActor.vz *= Math.pow(0.28, dt);
          if (!slideHitBall && !isReferee && Math.hypot(ball.x - userActor.x, ball.z - userActor.z) < 2.2) {
            slideHitBall = true;
            owner = userActor;
            pickCooldown = 0.45;
            lastTouchTeam = 'home';
            showToast(lang === 'ar' ? 'زحلقة نظيفة واستخلاص!' : 'Clean Slide Tackle!', 'skill', 1.4);
          }
          if (!slideHitVictim) {
            for (const opp of actors) {
              if (opp.isUser || opp.sentOff || (!isReferee && opp.team === 'home')) continue;
              if (Math.hypot(opp.x - userActor.x, opp.z - userActor.z) < 2.25) {
                slideHitVictim = true;
                opp.flopTimer = 4.6;
                opp.flopAge = 0;
                opp.flopSide = Math.random() < 0.5 ? 1 : -1;
                opp.vx = fx * 11;
                opp.vz = fz * 11;
                if (owner === opp) owner = null;
                if (!isReferee && !slideHitBall) {
                  const isRed = Math.random() < 0.22;
                  showCard(userActor, isRed, 'زحلقة خطيرة!', 'Reckless slide!');
                  if (!myRed) {
                    const inHomeBox = Math.abs(opp.x) <= 15 && opp.z >= HALF_L - 16.5;
                    callSetPiece(inHomeBox ? 'penalty' : 'freekick', 'away', opp.x, opp.z);
                  }
                } else if (isReferee && soundRef.current) {
                  playSlapSound();
                }
                break;
              }
            }
          }
        } else if (dribbleActiveTimer <= 0) {
          let tx = fx * forward + rx * strafe;
          let tz = fz * forward + rz * strafe;
          const len = Math.hypot(tx, tz);
          if (len > 0.01) {
            tx /= len;
            tz /= len;
            userActor.vx = THREE.MathUtils.damp(userActor.vx, tx * moveSpeed, 11, dt);
            userActor.vz = THREE.MathUtils.damp(userActor.vz, tz * moveSpeed, 11, dt);
          } else {
            userActor.vx = THREE.MathUtils.damp(userActor.vx, 0, 12, dt);
            userActor.vz = THREE.MathUtils.damp(userActor.vz, 0, 12, dt);
          }
        }
        userActor.x = THREE.MathUtils.clamp(userActor.x + userActor.vx * dt, -HALF_W + 1, HALF_W - 1);
        userActor.z = THREE.MathUtils.clamp(userActor.z + userActor.vz * dt, -HALF_L + 1, HALF_L - 1);
        userActor.yaw = yaw;

        // AI updates for all other 21 players
        const ballTeam = owner ? owner.team : lastTouchTeam;
        for (const a of actors) {
          if (a.isUser || a.sentOff) continue;
          if (a.kickTimer > 0) a.kickTimer = Math.max(0, a.kickTimer - dt);
          if (a.flopTimer > 0) {
            a.flopTimer = Math.max(0, a.flopTimer - dt);
            a.flopAge += dt;
            a.vx *= Math.pow(0.08, dt);
            a.vz *= Math.pow(0.08, dt);
            a.x = THREE.MathUtils.clamp(a.x + a.vx * dt, -HALF_W + 1, HALF_W - 1);
            a.z = THREE.MathUtils.clamp(a.z + a.vz * dt, -HALF_L + 1, HALF_L - 1);
            continue;
          }
          if (a.stunTimer > 0) {
            a.stunTimer = Math.max(0, a.stunTimer - dt);
            a.vx *= 0.88;
            a.vz *= 0.88;
            a.x += a.vx * dt;
            a.z += a.vz * dt;
            a.group.rotation.y += dt * 7;
            continue;
          }

          if (a.slideTimer > 0) {
            a.slideTimer = Math.max(0, a.slideTimer - dt);
            a.slideVx *= Math.pow(0.24, dt);
            a.slideVz *= Math.pow(0.24, dt);
            a.vx = a.slideVx;
            a.vz = a.slideVz;
            a.x = THREE.MathUtils.clamp(a.x + a.vx * dt, -HALF_W + 1, HALF_W - 1);
            a.z = THREE.MathUtils.clamp(a.z + a.vz * dt, -HALF_L + 1, HALF_L - 1);

            // Real visible physical collision during AI slide tackle!
            if (!a.slideHitDone) {
              const hitBallDist = Math.hypot(ball.x - a.x, ball.z - a.z);
              if (hitBallDist < 1.35 && owner && owner.team !== a.team && Math.hypot(owner.x - a.x, owner.z - a.z) > 1.55) {
                // Clean tackle on the ball!
                a.slideHitDone = true;
                owner = a;
                pickCooldown = 0.65;
                lastTouchTeam = a.team;
                if (soundRef.current) playKickSound(0.45);
                showToast(lang === 'ar' ? 'استخلاص بالزحلقة!' : 'Clean slide win!', 'info', 1.1);
              } else {
                for (const vic of actors) {
                  if (vic.team === a.team || vic.sentOff || vic.isGk || vic.flopTimer > 0) continue;
                  if (Math.hypot(vic.x - a.x, vic.z - a.z) < 1.85) {
                    a.slideHitDone = true;
                    const foulTeam: 'home' | 'away' = vic.team;
                    if (vic.isUser) {
                      userKnockedTimer = 1.05;
                      cameraShake = 0.34;
                    } else {
                      vic.flopTimer = 3.2;
                      vic.flopAge = 0;
                      vic.flopSide = Math.random() < 0.5 ? 1 : -1;
                      vic.vx = a.slideVx * 0.55;
                      vic.vz = a.slideVz * 0.55;
                    }
                    if (owner === vic) owner = null;
                    if (soundRef.current) playWhistleSound(false);
                    const inTargetBox =
                      foulTeam === 'home'
                        ? Math.abs(vic.x) <= 15 && vic.z <= -HALF_L + 16.5
                        : Math.abs(vic.x) <= 15 && vic.z >= HALF_L - 16.5;
                    if (!isReferee && Math.random() < 0.52) {
                      showCard(a, Math.random() < 0.14, 'تدخل بالزحلقة!', 'Slide tackle foul!');
                    }
                    // Brief delay so you SEE the player slide & victim fall before set-piece camera!
                    pendingFoul = {
                      timer: 0.92,
                      kind: inTargetBox ? 'penalty' : 'freekick',
                      team: foulTeam,
                      x: vic.x,
                      z: vic.z,
                      offender: a,
                    };
                    showToast(
                      foulTeam === 'home'
                        ? lang === 'ar' ? 'فاول على الخصم!' : 'Foul drawn!'
                        : lang === 'ar' ? 'فاول على فريقك!' : 'Foul against your team!',
                      'foul',
                      1.6
                    );
                    break;
                  }
                }
              }
            }
            continue;
          }

          if (a.isGk) {
            // Goalkeeper tracks ball X along goal line & dives toward fast shots!
            const goalZ = a.team === 'home' ? HALF_L - 1.6 : -HALF_L + 1.6;
            const gkSkill = a.team === 'home' ? homeGkSkill : oppGkSkill;
            const targetX = THREE.MathUtils.clamp(ball.x * 0.88, -GOAL_HALF_W + 0.5, GOAL_HALF_W - 0.5);
            const gkSpd = (isPowerBall ? 4.2 : 5.5) + gkSkill * (isPowerBall ? 3.4 : 5.2);
            const dx = targetX - a.x;
            a.vx = THREE.MathUtils.clamp(dx * 3.8, -gkSpd, gkSpd);
            a.x += a.vx * dt;
            a.z = THREE.MathUtils.damp(a.z, goalZ, 6, dt);
            a.yaw = a.team === 'home' ? 0 : Math.PI;

            // Save check! (Power shots blast past keepers much more often!)
            if (owner === null && Math.abs(ball.z - a.z) < 1.35 && Math.abs(ball.x - a.x) < 1.0 + gkSkill * 0.65 && ball.y < GOAL_H + 0.15) {
              const incomingSpd = Math.hypot(ball.vx, ball.vz);
              const saveChance = gkSkill * (isPowerBall ? 0.25 : 0.72);
              if (incomingSpd > 9 && Math.random() < saveChance) {
                ball.vz = -ball.vz * 0.55;
                ball.vx += (Math.random() - 0.5) * 8;
                ball.vy = 2.2;
                isPowerBall = false;
                pickCooldown = 0.25;
                a.diveOffset = 0.45;
                if (soundRef.current) playKickSound(0.6);
                showToast(lang === 'ar' ? 'تصدي الحارس!' : 'GREAT SAVE!', 'save', 1.2);
              }
            }
            a.diveOffset = THREE.MathUtils.damp(a.diveOffset, 0, 5, dt);
            continue;
          }

          // Outfield AI behavior
          let tx = a.homeX;
          let tz = a.homeZ;
          const distToBall = Math.hypot(ball.x - a.x, ball.z - a.z);
          const attacking = a.team === ballTeam;

          if (a === owner) {
            if (a.team === 'home') {
              // Teammate drives toward opponent goal or passes to user!
              tx = 0;
              tz = -HALF_L + 8;
              if (a.z < -26 && Math.random() < dt * 1.4) {
                // Shoot!
                owner = null;
                pickCooldown = 0.35;
                const dxg = (Math.random() - 0.5) * (GOAL_HALF_W * 1.4) - a.x;
                const dzg = -HALF_L - a.z;
                const dg = Math.hypot(dxg, dzg);
                ball.vx = (dxg / dg) * 26;
                ball.vz = (dzg / dg) * 26;
                ball.vy = 2.6;
                lastTouchTeam = 'home';
                lastShooter = a;
                if (soundRef.current) playKickSound(0.8);
              } else if (Math.hypot(userActor.x - a.x, userActor.z - a.z) < 22 && userActor.z < a.z + 2 && Math.random() < dt * 0.7) {
                // Pass to player!
                owner = null;
                pickCooldown = 0.3;
                const dxp = userActor.x - a.x;
                const dzp = userActor.z - a.z;
                const dp = Math.max(1, Math.hypot(dxp, dzp));
                ball.vx = (dxp / dp) * Math.min(22, dp * 1.0 + 7);
                ball.vz = (dzp / dp) * Math.min(22, dp * 1.0 + 7);
                ball.vy = 0.4;
                if (soundRef.current) playPassSound();
              }
            } else {
              // Opponent attacks player's goal (+Z)
              tx = Math.sin(elapsedMatch * 0.8 + a.number) * 8;
              tz = HALF_L - 8;
              if (a.z > (isUserGk ? 14 : 24) && Math.random() < dt * ((isUserGk ? 1.55 : 0.9) + Math.max(0, ratingDiff) * 0.04)) {
                owner = null;
                pickCooldown = 0.35;
                const dxg = (Math.random() - 0.5) * (GOAL_HALF_W * 1.55) - a.x;
                const dzg = HALF_L - a.z;
                const dg = Math.hypot(dxg, dzg);
                ball.vx = (dxg / dg) * (20 + oppSpeedScale * 5);
                ball.vz = (dzg / dg) * (20 + oppSpeedScale * 5);
                ball.vy = isUserGk ? 2.1 + Math.random() * 1.4 : 2.4;
                lastTouchTeam = 'away';
                if (soundRef.current) playKickSound(0.8);
              } else if (Math.random() < dt * 0.45) {
                // Opponent pass to teammate ahead
                const mate = actors.find((m) => m.team === 'away' && m !== a && !m.isGk && m.z > a.z + 3 && Math.hypot(m.x - a.x, m.z - a.z) < 28);
                if (mate) {
                  owner = null;
                  pickCooldown = 0.25;
                  const dxm = mate.x - a.x;
                  const dzm = mate.z - a.z;
                  const dm = Math.max(1, Math.hypot(dxm, dzm));
                  ball.vx = (dxm / dm) * 18;
                  ball.vz = (dzm / dm) * 18;
                  ball.vy = 0.35;
                  lastTouchTeam = 'away';
                }
              }
            }
          } else if (a.team === 'away' && distToBall < oppPressRadius && (!owner || owner.team === 'home')) {
            // Press the ball!
            tx = ball.x;
            tz = ball.z;
          } else if (a.team === 'home' && !owner && distToBall < 13 && Math.hypot(ball.x - userActor.x, ball.z - userActor.z) > 6) {
            tx = ball.x;
            tz = ball.z;
          } else {
            // Shift formation smoothly with ball Z
            const shift = (ball.z - 0) * 0.42;
            tz = THREE.MathUtils.clamp(a.homeZ + shift + (attacking ? (a.team === 'home' ? -10 : 10) : 0), -HALF_L + 8, HALF_L - 8);
            tx = THREE.MathUtils.clamp(a.homeX + ball.x * 0.16, -HALF_W + 3, HALF_W - 3);
          }

          // Gentle teammate/player separation force so players stay spaced apart realistically!
          let sepX = 0;
          let sepZ = 0;
          for (const other of actors) {
            if (other === a || other.sentOff || other.isGk) continue;
            const sdx = a.x - other.x;
            const sdz = a.z - other.z;
            const sd = Math.hypot(sdx, sdz);
            const minGap = other.team === a.team ? 4.4 : 2.3;
            if (sd > 0.05 && sd < minGap) {
              const push = ((minGap - sd) / minGap) * 4.2;
              sepX += (sdx / sd) * push;
              sepZ += (sdz / sd) * push;
            }
          }

          const dx = tx - a.x + sepX;
          const dz = tz - a.z + sepZ;
          const d = Math.hypot(dx, dz);
          const spd = (a.team === 'away' ? 7.8 * oppSpeedScale : 8.0) * (a === owner ? 0.88 : 1);
          if (d > 0.6) {
            a.vx = THREE.MathUtils.damp(a.vx, (dx / d) * spd, 6, dt);
            a.vz = THREE.MathUtils.damp(a.vz, (dz / d) * spd, 6, dt);
            a.yaw = Math.atan2(-a.vx, -a.vz);
          } else {
            a.vx = THREE.MathUtils.damp(a.vx, 0, 8, dt);
            a.vz = THREE.MathUtils.damp(a.vz, 0, 8, dt);
          }
          a.x = THREE.MathUtils.clamp(a.x + a.vx * dt, -HALF_W + 1, HALF_W - 1);
          a.z = THREE.MathUtils.clamp(a.z + a.vz * dt, -HALF_L + 1, HALF_L - 1);
        }

        // Ball Physics & Possession
        if (owner) {
          const carryDist = owner.isUser ? 1.15 : 0.92;
          const ox = owner.x - Math.sin(owner.yaw) * carryDist;
          const oz = owner.z - Math.cos(owner.yaw) * carryDist;
          ball.x = THREE.MathUtils.damp(ball.x, ox, 22, dt);
          ball.z = THREE.MathUtils.damp(ball.z, oz, 22, dt);
          ball.y = 0.24;
          ball.vx = owner.vx;
          ball.vz = owner.vz;
          ball.vy = 0;
          lastTouchTeam = owner.team;

          // Steal / visible AI slide tackle initiation (BOTH teams can commit fouls!)
          if (pickCooldown <= 0 && !pendingFoul) {
            for (const other of actors) {
              if (other.team === owner.team || other.stunTimer > 0 || other.flopTimer > 0 || other.slideTimer > 0 || other.sentOff) continue;
              const td = Math.hypot(other.x - ball.x, other.z - ball.z);

              // Much less frequent, realistic visible slide tackles from BOTH away & home AI!
              if (
                !other.isUser &&
                !other.isGk &&
                aiTackleCooldown <= 0 &&
                td < 4.4 &&
                td > 1.75 &&
                Math.random() < dt * (owner.isUser ? 0.24 : 0.14)
              ) {
                aiTackleCooldown = 11.5;
                const ddx = owner.x - other.x;
                const ddz = owner.z - other.z;
                const dlen = Math.max(0.2, Math.hypot(ddx, ddz));
                other.slideTimer = 0.58;
                other.slideHitDone = false;
                other.slideVx = (ddx / dlen) * 15.2;
                other.slideVz = (ddz / dlen) * 15.2;
                other.yaw = Math.atan2(-other.slideVx, -other.slideVz);
                if (soundRef.current) playSlideSound();
                // NO instant foul here! Collision is evaluated live during the slide animation!
                break;
              }

              if (td < (other.isUser ? 1.5 : 1.15)) {
                owner = other;
                pickCooldown = 0.55;
                lastTouchTeam = other.team;
                if (other.isUser) {
                  showToast(lang === 'ar' ? 'استخلاص رائع!' : 'Ball Won!', 'info', 0.9);
                }
                break;
              }
            }
          }
        } else {
          // Free ball physics (slightly heavier dip on Power Shots!)
          ball.vy -= (isPowerBall ? 17.5 : 14.5) * dt;
          ball.x += ball.vx * dt;
          ball.y += ball.vy * dt;
          ball.z += ball.vz * dt;

          if (ball.y < 0.24) {
            ball.y = 0.24;
            if (Math.abs(ball.vy) > 1.8) ball.vy = -ball.vy * 0.52;
            else ball.vy = 0;
            ball.vx *= Math.pow(0.28, dt);
            ball.vz *= Math.pow(0.28, dt);
            if (Math.hypot(ball.vx, ball.vz) < 16) isPowerBall = false;
          }

          // Side boundaries bounce softly in (keeps match flowing fast!)
          if (Math.abs(ball.x) > HALF_W) {
            ball.x = Math.sign(ball.x) * HALF_W;
            ball.vx = -ball.vx * 0.65;
          }

          // Goal posts & Goal Line detection
          if (ball.z < -HALF_L) {
            if (Math.abs(ball.x) < GOAL_HALF_W - 0.12 && ball.y < GOAL_H) {
              if (isReferee) {
                refDecision = {
                  kind: 'goal',
                  team: 'home',
                  x: ball.x,
                  z: -HALF_L,
                  label: lang === 'ar' ? `هدف لـ ${fixture.playerTeamShort}! هل تحتسبه؟` : `Goal for ${fixture.playerTeamShort}! Count it?`,
                };
                phase = 'ref_goal_decision';
                if (soundRef.current) playWhistleSound(true);
              } else {
                // HOME (User's Team) SCORES!!
                teamScore += 1;
                crowdCheerTimer = 4.2;
                if (lastShooter === userActor) {
                  myGoals += 1;
                  phase = 'celebrating';
                  phaseTimer = 4.6;
                  celebrationTime = 0;
                  celebrationStyle = 'siuuu';
                  lastScorerLabel = `${playerName} (${Math.ceil(elapsedMatch)}')`;
                  spawnConfetti(userActor.x, userActor.z);
                  if (soundRef.current) playGoalFanfare();
                  showToast(lang === 'ar' ? 'قوووووووول! اختر احتفاليتك!' : 'GOOOOOAL! Pick your celebration!', 'goal', 4.4);
                } else {
                  // Teammate scored! Award ASSIST if user passed within 9s!
                  const gotAssist = lastPasser === userActor && elapsedMatch - lastUserPassAt < 9.5;
                  if (gotAssist) {
                    myAssists += 1;
                    showToast(lang === 'ar' ? 'هدف + أسيست من تمريرتك! 🎯' : 'GOAL + YOUR ASSIST! 🎯', 'assist', 2.8);
                  } else {
                    showToast(lang === 'ar' ? 'هدف لفريقك!' : 'TEAM GOAL!', 'goal', 2.4);
                  }
                  phase = 'teammate_goal';
                  phaseTimer = 2.6;
                  lastScorerLabel = `${fixture.playerTeamShort} (${Math.ceil(elapsedMatch)}')`;
                  spawnConfetti(ball.x, -HALF_L + 4);
                  if (soundRef.current) playCrowdRoar();
                }
              }
            } else if (Math.abs(Math.abs(ball.x) - GOAL_HALF_W) < 0.45 && ball.y < GOAL_H + 0.3) {
              ball.z = -HALF_L + 0.25;
              ball.vz = -ball.vz * 0.65;
              if (soundRef.current) playPostClang();
              showToast(lang === 'ar' ? 'في القائم!!' : 'OFF THE POST!!', 'info', 1.2);
            } else {
              ball.z = -HALF_L + 0.5;
              ball.vz = -ball.vz * 0.45;
            }
          } else if (ball.z > HALF_L) {
            if (Math.abs(ball.x) < GOAL_HALF_W - 0.12 && ball.y < GOAL_H) {
              if (isReferee) {
                refDecision = {
                  kind: 'goal',
                  team: 'away',
                  x: ball.x,
                  z: HALF_L,
                  label: lang === 'ar' ? `هدف لـ ${fixture.opponentShort}! هل تحتسبه؟` : `Goal for ${fixture.opponentShort}! Count it?`,
                };
                phase = 'ref_goal_decision';
                if (soundRef.current) playWhistleSound(true);
              } else {
                oppScore += 1;
                crowdCheerTimer = 3.2;
                phase = 'goal_conceded';
                phaseTimer = 2.5;
                lastScorerLabel = `${fixture.opponentShort} (${Math.ceil(elapsedMatch)}')`;
                if (soundRef.current) playWhistleSound(false);
                showToast(lang === 'ar' ? 'هدف للخصم!' : 'Opponent Scored!', 'info', 2.2);
              }
            } else {
              ball.z = HALF_L - 0.5;
              ball.vz = -ball.vz * 0.45;
            }
          }

          // Pickup check
          if (pickCooldown <= 0 && ball.y < 1.35) {
            for (const a of actors) {
              if (a.stunTimer > 0 || a.flopTimer > 0 || a.sentOff) continue;
              const d = Math.hypot(a.x - ball.x, a.z - ball.z);
              if (d < (a.isUser ? 1.65 : 1.15)) {
                owner = a;
                pickCooldown = 0.25;
                if (a.team === 'home' && !a.isUser && lastPasser === userActor) {
                  // Keep assist window alive!
                } else if (a.team === 'away') {
                  lastPasser = null;
                }
                break;
              }
            }
          }
        }
      }

      // Sync actor meshes & stride / hilarious ragdoll flop animations
      for (const a of actors) {
        if (a.sentOff) {
          a.group.visible = false;
          continue;
        }
        a.group.position.set(a.x, 0, a.z);
        if (a.slideTimer > 0) {
          a.group.position.y = 0.18;
          a.group.rotation.set(-1.12, a.yaw, 0.15);
          a.leftLeg.rotation.x = 1.2;
          a.rightLeg.rotation.x = 0.55;
          a.leftArm.rotation.x = -0.7;
          a.rightArm.rotation.x = 0.5;
        } else if (phase === 'set_piece_flight' && setPiece && setPiece.wallJumpTimer > 0 && setPiece.wallActors.includes(a)) {
          const j = Math.sin((setPiece.wallJumpTimer / 0.75) * Math.PI) * 0.95;
          a.group.position.y = Math.max(0, j);
          a.group.rotation.set(0, a.yaw, 0);
          a.leftArm.rotation.x = -2.1;
          a.rightArm.rotation.x = -2.1;
        } else if (a.flopTimer > 0) {
          // Hilarious rolling tumble across the grass after slap or slide tackle!
          const t = a.flopAge;
          const airY =
            t < 0.36
              ? Math.sin((t / 0.36) * Math.PI) * 1.25
              : t < 0.72
                ? Math.sin(((t - 0.36) / 0.36) * Math.PI) * 0.48
                : t < 1.05
                  ? Math.sin(((t - 0.72) / 0.33) * Math.PI) * 0.22
                  : 0;
          const fallP = Math.min(1, t / 0.35);
          a.group.position.y = Math.max(0.22 * fallP, airY + 0.22 * fallP);
          // Continuous funny barrel-roll while sliding across the turf!
          const rollingSpeed = Math.max(0, 1 - t / 3.4);
          const rollZ = t * 11.5 * a.flopSide * (0.18 + rollingSpeed * 0.82);
          const yawSpin = t < 0.48 ? t * 9 * a.flopSide : 0.48 * 9 * a.flopSide;
          a.group.rotation.set(-Math.PI * 0.48 * fallP, a.yaw + yawSpin, rollZ);
          a.leftArm.rotation.z = 1.55 * fallP;
          a.rightArm.rotation.z = -1.55 * fallP;
          a.leftLeg.rotation.z = 0.52 * fallP;
          a.rightLeg.rotation.z = -0.52 * fallP;
          a.leftLeg.rotation.x = Math.sin(t * 14) * (t > 1.8 ? 0.22 : 0.9);
          a.rightLeg.rotation.x = -Math.sin(t * 14) * (t > 1.8 ? 0.22 : 0.9);
        } else if (phase === 'celebrating' && a.isUser) {
          // Animated Goal Celebration!
          let yJump = 0;
          let rotY = a.yaw;
          let bodyPitch = 0;
          if (celebrationStyle === 'siuuu') {
            const p = (celebrationTime * 1.4) % 1;
            yJump = p < 0.5 ? Math.sin(p * Math.PI * 2) * 1.15 : 0;
            rotY = celebrationTime * 5.2;
            a.leftArm.rotation.z = 1.9;
            a.rightArm.rotation.z = -1.9;
            a.leftArm.rotation.x = 0.4;
            a.rightArm.rotation.x = 0.4;
          } else if (celebrationStyle === 'slide') {
            bodyPitch = -0.55;
            a.leftLeg.rotation.x = 1.25;
            a.rightLeg.rotation.x = 1.25;
            a.leftArm.rotation.x = -0.7;
            a.rightArm.rotation.x = -0.7;
          } else if (celebrationStyle === 'roar') {
            a.leftArm.rotation.z = 1.5;
            a.rightArm.rotation.z = -1.5;
            a.leftArm.rotation.x = -1.4;
            a.rightArm.rotation.x = -1.4;
          } else {
            // flip!
            bodyPitch = celebrationTime * 6.5;
            yJump = Math.abs(Math.sin(celebrationTime * 3.4)) * 1.4;
          }
          a.group.position.y = Math.max(0, yJump);
          a.group.rotation.set(bodyPitch, rotY, 0);
        } else if (a.stunTimer <= 0) {
          a.group.rotation.set(0, a.yaw, a.diveOffset);
          a.leftArm.rotation.z *= 0.8;
          a.rightArm.rotation.z *= 0.8;
          a.leftLeg.rotation.z *= 0.8;
          a.rightLeg.rotation.z *= 0.8;
          const spd = Math.hypot(a.vx, a.vz);
          if (spd > 0.4) {
            a.stridePhase += dt * spd * 1.25;
            const swing = Math.sin(a.stridePhase) * 0.62;
            a.leftLeg.rotation.x = swing;
            a.rightLeg.rotation.x = -swing;
            a.leftArm.rotation.x = -swing * 0.6;
            a.rightArm.rotation.x = swing * 0.6;
          } else {
            a.leftLeg.rotation.x *= 0.85;
            a.rightLeg.rotation.x *= 0.85;
            a.leftArm.rotation.x *= 0.85;
            a.rightArm.rotation.x *= 0.85;
          }
        }
        a.group.visible = !(cameraMode === 'fp' && a.isUser && phase !== 'celebrating');
      }

      // Also render the Referee avatar when in 3rd-person Referee mode!
      if (isReferee) {
        userActor.group.position.set(userActor.x, 0, userActor.z);
        userActor.group.rotation.set(slideActiveTimer > 0 ? -1.1 : 0, userActor.yaw, 0);
        const rSpd = Math.hypot(userActor.vx, userActor.vz);
        if (rSpd > 0.4 && slideActiveTimer <= 0) {
          userActor.stridePhase += dt * rSpd * 1.25;
          const sw = Math.sin(userActor.stridePhase) * 0.6;
          userActor.leftLeg.rotation.x = sw;
          userActor.rightLeg.rotation.x = -sw;
          userActor.leftArm.rotation.x = -sw * 0.55;
          userActor.rightArm.rotation.x = sw * 0.55;
        }
        userActor.group.visible = cameraMode !== 'fp';
      }

      // Sync ball mesh & spin
      ballMesh.position.set(ball.x, ball.y, ball.z);
      const bSpd = Math.hypot(ball.vx, ball.vz);
      if (bSpd > 0.1) {
        ballMesh.rotation.x += (ball.vz * dt) / 0.24;
        ballMesh.rotation.z -= (ball.vx * dt) / 0.24;
      }
      ballShadow.position.set(ball.x, 0.025, ball.z);
      const shadowScale = Math.max(0.45, 1 - (ball.y - 0.24) * 0.1);
      ballShadow.scale.setScalar(shadowScale);

      // Fiery Power Shot aura & trailing sparks
      const showAura = powerWindupTimer > 0 || (isPowerBall && powerTrailTimer > 0);
      powerAura.visible = showAura;
      if (showAura) {
        powerAura.position.set(ball.x, ball.y, ball.z);
        const pulse = 1 + Math.sin(performance.now() * 0.028) * 0.22;
        powerAura.scale.setScalar(powerWindupTimer > 0 ? 1.45 * pulse : 1.08 * pulse);
      }
      if (isPowerBall && powerTrailTimer > 0) {
        for (let i = trailCount - 1; i > 0; i--) {
          trailPos[i].copy(trailPos[i - 1]);
        }
        trailPos[0].set(ball.x, ball.y, ball.z);
        for (let i = 0; i < trailCount; i++) {
          powerTrail[i].visible = true;
          powerTrail[i].position.copy(trailPos[i]);
        }
      } else {
        for (let i = 0; i < trailCount; i++) {
          powerTrail[i].visible = false;
          trailPos[i].set(ball.x, ball.y, ball.z);
        }
      }

      // 3D aiming arc dots for Free Kicks & Penalties (matches exact whip-dip arc over wall!)
      if (phase === 'set_piece_aim' && setPiece) {
        const dirX = -Math.sin(yaw);
        const dirZ = -Math.cos(yaw);
        const clampedP = THREE.MathUtils.clamp(pitch, -0.05, 0.44);
        const vHor = 34;
        const vy0 = setPiece.kind === 'penalty' ? Math.max(1.4, 2.3 + clampedP * 10.5) : Math.max(6.8, 7.9 + clampedP * 11.2);
        for (let i = 0; i < aimDots.length; i++) {
          const tt = (i + 1) * 0.068;
          const ax = setPiece.spotX + dirX * vHor * tt;
          const az = setPiece.spotZ + dirZ * vHor * tt;
          const ay = Math.max(0.18, 0.24 + vy0 * tt - 0.5 * 16.2 * tt * tt);
          aimDots[i].visible = true;
          aimDots[i].position.set(ax, ay, az);
        }
      } else {
        aimDots.forEach((d) => { d.visible = false; });
      }

      // Update pass target ring highlight
      if (phase === 'playing' && owner === userActor) {
        const tgt = findBestPassTarget();
        if (tgt) {
          targetRing.visible = true;
          targetRing.position.set(tgt.x, 0.05, tgt.z);
        } else {
          targetRing.visible = false;
        }
      } else {
        targetRing.visible = false;
      }

      // Camera positioning (full vertical look in both 1st & 3rd person!)
      const shakeX = cameraShake > 0 ? (Math.random() - 0.5) * cameraShake * 0.55 : 0;
      const shakeY = cameraShake > 0 ? (Math.random() - 0.5) * cameraShake * 0.55 : 0;
      if (phase === 'celebrating') {
        fpBoots.visible = false;
        const orbAng = celebrationTime * 0.9;
        _targetPos.set(
          userActor.x + Math.sin(orbAng) * 5.2,
          2.35,
          userActor.z + Math.cos(orbAng) * 5.2
        );
        camera.position.lerp(_targetPos, 0.09);
        _camLook.set(userActor.x, 1.15, userActor.z);
        camera.lookAt(_camLook);
        camera.fov = THREE.MathUtils.damp(camera.fov, 64, 5, dt);
        camera.updateProjectionMatrix();
      } else if ((phase === 'ref_goal_decision' || phase === 'ref_foul_decision') && refDecision) {
        fpBoots.visible = false;
        _targetPos.set(refDecision.x + 8, 5.2, refDecision.z + (refDecision.z < 0 ? 12 : -12));
        camera.position.lerp(_targetPos, 0.1);
        _camLook.set(refDecision.x, 1.0, refDecision.z);
        camera.lookAt(_camLook);
      } else if (phase === 'set_piece_choice' && setPiece) {
        fpBoots.visible = false;
        const attackDir = setPiece.team === 'home' ? -1 : 1;
        _targetPos.set(setPiece.spotX + 4.5, 4.4, setPiece.spotZ - attackDir * 7.8);
        camera.position.lerp(_targetPos, 0.12);
        _camLook.set(setPiece.spotX, 1.1, setPiece.spotZ + attackDir * 14);
        camera.lookAt(_camLook);
        camera.fov = THREE.MathUtils.damp(camera.fov, 62, 5, dt);
        camera.updateProjectionMatrix();
      } else if (phase === 'set_piece_flight' && setPiece) {
        fpBoots.visible = false;
        const attackDir = setPiece.team === 'home' ? -1 : 1;
        _targetPos.set(setPiece.spotX * 0.5, 3.2, setPiece.spotZ - attackDir * 6.5);
        camera.position.lerp(_targetPos, 0.08);
        _camLook.set(ball.x, Math.max(0.8, ball.y), ball.z);
        camera.lookAt(_camLook);
      } else if (cameraMode === 'fp') {
        fpBoots.visible = true;
        const spd = Math.hypot(userActor.vx, userActor.vz);
        const bob = spd > 1 && slideActiveTimer <= 0 && userKnockedTimer <= 0 ? Math.sin(elapsedMatch * 12) * 0.065 : 0;
        const slideDrop = slideActiveTimer > 0 ? 0.92 : userKnockedTimer > 0 ? 0.85 : gkDiveTimer > 0 ? 0.55 : 0;
        const tilt =
          gkDiveTimer > 0
            ? -gkDiveDir * 0.42
            : slideActiveTimer > 0
              ? 0.2
              : userKnockedTimer > 0
                ? 0.34
                : dribbleActiveTimer > 0
                  ? dribbleDir * 0.09
                  : slapRecoil > 0
                    ? Math.sin(slapRecoil * 35) * 0.08
                    : 0;
        camera.position.set(userActor.x + shakeX, 1.62 - slideDrop + bob + shakeY, userActor.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.set(pitch + (slideActiveTimer > 0 ? 0.14 : 0), yaw, tilt);
        const targetFov =
          powerWindupTimer > 0
            ? 54
            : powerTrailTimer > 0.95
              ? 88
              : slideActiveTimer > 0
                ? 84
                : dribbleActiveTimer > 0
                  ? 82
                  : keys['ShiftLeft'] && spd > 9
                    ? 78
                    : 72;
        if (Math.abs(camera.fov - targetFov) > 0.15) {
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, powerWindupTimer > 0 ? 11 : 7, dt);
          camera.updateProjectionMatrix();
        }
        // Subtle boot swing when running or sliding forward
        leftBoot.position.z = slideActiveTimer > 0 ? -0.95 : -0.58 + Math.sin(elapsedMatch * 12) * (spd > 1 ? 0.08 : 0);
        rightBoot.position.z = slideActiveTimer > 0 ? -0.78 : -0.58 - Math.sin(elapsedMatch * 12) * (spd > 1 ? 0.08 : 0);
      } else {
        fpBoots.visible = false;
        const vertOff = Math.sin(pitch) * 5.2;
        const horizOff = Math.max(2.6, Math.cos(pitch) * 6.5);
        _v3.set(Math.sin(yaw) * horizOff, THREE.MathUtils.clamp(3.1 - vertOff * 0.55, 1.15, 8.2), Math.cos(yaw) * horizOff);
        _targetPos.set(userActor.x + _v3.x + shakeX, _v3.y + shakeY, userActor.z + _v3.z);
        camera.position.lerp(_targetPos, 0.16);
        _camLook.set(userActor.x - Math.sin(yaw) * 6, 1.25 + vertOff * 0.95, userActor.z - Math.cos(yaw) * 6);
        camera.lookAt(_camLook);
        const targetFov = powerWindupTimer > 0 ? 58 : 72;
        if (Math.abs(camera.fov - targetFov) > 0.2) {
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 9, dt);
          camera.updateProjectionMatrix();
        }
      }

      renderer.render(scene, camera);

      hudTimer += dt;
      if (hudTimer >= 0.08) {
        hudTimer = 0;
        drawRadar();
        setHud({
          minute: Math.min(90, Math.floor(elapsedMatch)),
          half,
          teamScore,
          oppScore,
          myGoals,
          myAssists,
          myDribbles,
          mySaves,
          myYellows,
          myRed,
          homeReds,
          awayReds,
          stamina: Math.round(stamina),
          shotPower: Math.round(shotPower * 100),
          powerShotCd: Number(powerShotCd.toFixed(1)),
          powerCharging: powerWindupTimer > 0,
          dribbleCd: Number(dribbleCd.toFixed(1)),
          slideCd: Number(slideCd.toFixed(1)),
          slapCd: Number(slapCd.toFixed(1)),
          hasBall: owner === userActor,
          teammateHasBall: Boolean(owner && owner.team === 'home' && !owner.isUser),
          pointerLocked,
          cameraMode,
          phase,
          setPiece: setPiece
            ? { kind: setPiece.kind, team: setPiece.team, takerName: setPiece.takerName }
            : null,
          refDecision: refDecision
            ? { kind: refDecision.kind, team: refDecision.team, foulKind: refDecision.foulKind, label: refDecision.label }
            : null,
          celebrationStyle,
          lastScorerLabel,
          cardBanner,
          toastText: toastTimer > 0 ? toastText : '',
          toastKind,
        });
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
      pitchTex.dispose();
      renderer.dispose();
    };
  }, [fixture, isReferee, isUserGk, lang, playerName, playerOverall, playerPosition]);

  const handleCelebrate = useCallback((style: CelebrationStyle) => {
    actionsRef.current.celebrate(style);
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950 select-none">
      {/* Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Top Minimal Scoreboard Bar (solid rgba, NO backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex items-start justify-between px-4">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onAbortToHub}
            className="flex items-center gap-1.5 rounded-lg bg-slate-900/90 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/15 hover:bg-slate-800 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{lang === 'ar' ? 'خروج' : 'Exit'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label="Toggle audio"
            className="flex items-center justify-center rounded-lg bg-slate-900/90 p-2 text-white ring-1 ring-white/15 hover:bg-slate-800 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
          </button>
        </div>

        {/* Scoreboard */}
        <div className="flex items-center gap-3 rounded-xl bg-slate-950/92 px-4 py-2 text-white ring-1 ring-white/20 shadow-lg">
          <div className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-full ring-1 ring-white/40" style={{ backgroundColor: fixture.playerPrimary }} />
            <span className="font-mono text-xs font-bold">{fixture.playerTeamShort}</span>
            {hud.homeReds > 0 && <span className="h-3.5 w-2.5 rounded-[2px] bg-rose-500" title="Red cards" />}
          </div>
          <span className="font-mono text-xl font-extrabold tabular-nums text-amber-300">
            {hud.teamScore} - {hud.oppScore}
          </span>
          <div className="flex items-center gap-1.5">
            {hud.awayReds > 0 && <span className="h-3.5 w-2.5 rounded-[2px] bg-rose-500" title="Red cards" />}
            <span className="font-mono text-xs font-bold">{fixture.opponentShort}</span>
            <span className="h-3.5 w-3.5 rounded-full ring-1 ring-white/40" style={{ backgroundColor: fixture.opponentPrimary }} />
          </div>
          <div className="flex items-center gap-2 border-s border-white/20 ps-3 font-mono text-xs font-bold">
            <span className="text-slate-300">{lang === 'ar' ? `ش${hud.half}` : `H${hud.half}`}</span>
            <span className="text-sm tabular-nums text-emerald-400">{hud.minute}'</span>
            {hud.myYellows > 0 && !hud.myRed && <span className="h-3.5 w-2.5 rounded-[2px] bg-yellow-400" title="Your yellow card" />}
            {hud.myRed && <span className="h-3.5 w-2.5 rounded-[2px] bg-rose-600" title="Your red card" />}
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => actionsRef.current.toggleCamera()}
            className="flex items-center gap-1.5 rounded-lg bg-slate-900/90 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/15 hover:bg-slate-800 cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>{hud.cameraMode === 'fp' ? (lang === 'ar' ? 'منظور أول' : '1st Person') : (lang === 'ar' ? 'خلف اللاعب' : '3rd Person')}</span>
          </button>
          <button
            type="button"
            onClick={() => actionsRef.current.skipRest()}
            className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            <FastForward className="h-3.5 w-3.5" />
            <span>{lang === 'ar' ? 'إنهاء وسكيب الباقي' : 'Sim Rest'}</span>
          </button>
        </div>
      </div>

      {/* Subtle Aim Reticle */}
      {hud.phase === 'playing' && hud.cameraMode === 'fp' && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div
            className={`h-5 w-5 rounded-full border-2 ${
              hud.hasBall ? 'border-amber-300' : 'border-white/55'
            }`}
          />
        </div>
      )}

      {/* Referee Card Overlay (Yellow / Red) */}
      {hud.cardBanner && (
        <div className="pointer-events-none absolute inset-x-0 top-20 z-30 flex justify-center px-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-950/95 px-5 py-3 shadow-2xl ring-2 ring-white/25">
            <span
              className={`h-8 w-6 rounded-[3px] shadow ${
                hud.cardBanner.kind === 'red' ? 'bg-rose-600' : 'bg-yellow-400'
              }`}
            />
            <span
              className={`text-base font-extrabold ${
                hud.cardBanner.kind === 'red' ? 'text-rose-400' : 'text-yellow-300'
              }`}
            >
              {hud.cardBanner.label}
            </span>
          </div>
        </div>
      )}

      {/* Event Toast */}
      {hud.toastText && hud.phase !== 'celebrating' && !hud.cardBanner && (
        <div className="pointer-events-none absolute inset-x-0 top-20 z-20 flex justify-center">
          <div
            className={`rounded-lg px-4 py-1.5 text-sm font-bold shadow-lg ${
              hud.toastKind === 'goal'
                ? 'bg-emerald-500 text-slate-950'
                : hud.toastKind === 'skill'
                  ? 'bg-amber-400 text-slate-950'
                  : hud.toastKind === 'assist'
                    ? 'bg-sky-400 text-slate-950'
                    : hud.toastKind === 'foul'
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-900/90 text-white ring-1 ring-white/20'
            }`}
          >
            {hud.toastText}
          </div>
        </div>
      )}

      {/* Crooked Referee Decision Modal: Count/Disallow Goal OR Call/Ignore Foul! */}
      {(hud.phase === 'ref_goal_decision' || hud.phase === 'ref_foul_decision') && hud.refDecision && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/62 px-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-950/95 p-6 text-center text-white ring-2 ring-yellow-400 shadow-2xl">
            <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-yellow-400 text-slate-950">
              <Gavel className="h-5 w-5" />
            </div>
            <p className="text-xs font-extrabold text-yellow-300">
              {hud.refDecision.kind === 'goal'
                ? lang === 'ar' ? 'قرار الحكم على الهدف' : 'REFEREE GOAL DECISION'
                : lang === 'ar' ? 'قرار الحكم على الخطأ' : 'REFEREE FOUL DECISION'}
            </p>
            <h2 className="font-display mt-1.5 text-xl font-extrabold">{hud.refDecision.label}</h2>
            {hud.refDecision.kind === 'goal' ? (
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => actionsRef.current.refDecideGoal(true)}
                  className="flex-1 rounded-lg bg-emerald-500 py-3 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  {lang === 'ar' ? 'احسب الهدف' : 'Count Goal'}
                </button>
                <button
                  type="button"
                  onClick={() => actionsRef.current.refDecideGoal(false)}
                  className="flex-1 rounded-lg bg-rose-600 py-3 text-sm font-extrabold text-white hover:bg-rose-500 cursor-pointer"
                >
                  {lang === 'ar' ? 'إلغاء الهدف!' : 'Disallow Goal!'}
                </button>
              </div>
            ) : (
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => actionsRef.current.refDecideFoul(true)}
                  className="flex-1 rounded-lg bg-amber-400 py-3 text-sm font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
                >
                  {lang === 'ar' ? 'احتساب الفاول' : 'Call Foul'}
                </button>
                <button
                  type="button"
                  onClick={() => actionsRef.current.refDecideFoul(false)}
                  className="flex-1 rounded-lg bg-slate-700 py-3 text-sm font-bold text-white hover:bg-slate-600 cursor-pointer"
                >
                  {lang === 'ar' ? 'تجاهل — العب!' : 'Play On (Ignore)'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Set-Piece Choice Overlay (Free Kick / Penalty) */}
      {hud.phase === 'set_piece_choice' && hud.setPiece && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/60 px-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-950/95 p-6 text-center text-white ring-2 ring-amber-400 shadow-2xl">
            <p className="text-xs font-bold text-amber-400">
              {hud.setPiece.team === 'home'
                ? lang === 'ar' ? 'قرار الحكم لفريقك!' : 'REFEREE AWARDED!'
                : lang === 'ar' ? 'خطأ ضد فريقك!' : 'FOUL AGAINST YOU!'}
            </p>
            <h2 className="font-display mt-1.5 text-2xl font-extrabold">
              {hud.setPiece.kind === 'penalty'
                ? hud.setPiece.team === 'home'
                  ? lang === 'ar' ? 'ركلة جزاء (بلنتي)!' : 'PENALTY KICK!'
                  : lang === 'ar' ? 'ركلة جزاء للخصم!' : 'OPPONENT PENALTY!'
                : hud.setPiece.team === 'home'
                  ? lang === 'ar' ? 'فاول / ركلة حرة!' : 'FREE KICK!'
                  : lang === 'ar' ? 'فاول للخصم!' : 'OPPONENT FREE KICK!'}
            </h2>
            {hud.setPiece.team === 'home' && !isReferee ? (
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => actionsRef.current.takeSetPieceSelf()}
                  className="flex-1 rounded-lg bg-amber-400 py-3 text-sm font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
                >
                  {lang === 'ar' ? 'أشوطها أنا' : "I'll Take It"}
                </button>
                <button
                  type="button"
                  onClick={() => actionsRef.current.takeSetPieceTeammate()}
                  className="flex-1 rounded-lg bg-sky-600 py-3 text-sm font-bold text-white hover:bg-sky-500 cursor-pointer"
                >
                  {lang === 'ar' ? 'زميلي يشوطها' : 'Teammate Takes It'}
                </button>
              </div>
            ) : (
              <div className="mt-5 flex flex-col items-center gap-3">
                <p className="text-xs text-slate-300">
                  {lang === 'ar' ? `المنفذ: ${hud.setPiece.takerName}` : `Taker: ${hud.setPiece.takerName}`}
                </p>
                <button
                  type="button"
                  onClick={() => actionsRef.current.executeOpponentSetPiece()}
                  className="rounded-lg bg-rose-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-rose-500 cursor-pointer"
                >
                  {lang === 'ar' ? 'تنفيذ الركلة الآن' : 'Execute Now'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Set-Piece Aim Bar (User taking Penalty / Free Kick) */}
      {hud.phase === 'set_piece_aim' && hud.setPiece && (
        <div className="absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl bg-slate-950/92 px-4 py-2.5 ring-2 ring-amber-400 shadow-2xl">
            <span className="text-xs font-extrabold text-amber-300">
              {hud.setPiece.kind === 'penalty'
                ? lang === 'ar' ? 'ركلة جزاء' : 'PENALTY'
                : lang === 'ar' ? 'ركلة حرة' : 'FREE KICK'}
            </span>
            <button
              type="button"
              onClick={() => actionsRef.current.shootSetPiece(false)}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
            >
              <Footprints className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'تسديد (Space)' : 'Shoot (Space)'}</span>
            </button>
            <button
              type="button"
              onClick={() => actionsRef.current.shootSetPiece(true)}
              disabled={hud.powerCharging}
              className="flex items-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-orange-400 cursor-pointer whitespace-nowrap"
            >
              <Flame className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'باور شوت (Q)' : 'Power Shot (Q)'}</span>
            </button>
          </div>
          <p className="rounded bg-slate-950/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
            {lang === 'ar'
              ? 'وجّه بالماوس أو WASD / I-K · ثم Space تسديد أو Q باور شوت'
              : 'Aim with Mouse or WASD / I-K · Space Shoot · Q Power Shot'}
          </p>
        </div>
      )}

      {/* Half-Time Break Overlay */}
      {hud.phase === 'halftime' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 px-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-950/95 p-6 text-center text-white ring-1 ring-white/20 shadow-2xl">
            <p className="text-xs font-bold text-amber-400">
              {lang === 'ar' ? 'نهاية الشوط الأول (45\')' : 'HALF-TIME (45\')'}
            </p>
            <h2 className="font-display mt-2 text-3xl font-extrabold tabular-nums">
              {fixture.playerTeamShort} {hud.teamScore} - {hud.oppScore} {fixture.opponentShort}
            </h2>
            <div className="mt-4 flex justify-center gap-6 font-mono text-xs tabular-nums text-slate-300">
              <span>{lang === 'ar' ? 'أهدافك' : 'Goals'}: {hud.myGoals}</span>
              <span>{lang === 'ar' ? 'أسيست' : 'Assists'}: {hud.myAssists}</span>
              <span>{lang === 'ar' ? 'مراوغات' : 'Dribbles'}: {hud.myDribbles}</span>
            </div>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => actionsRef.current.startSecondHalf()}
                className="flex-1 rounded-lg bg-emerald-500 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                {lang === 'ar' ? 'ابدأ الشوط الثاني' : 'Start 2nd Half'}
              </button>
              <button
                type="button"
                onClick={() => actionsRef.current.skipRest()}
                className="flex-1 rounded-lg bg-slate-800 py-3 text-sm font-bold text-white ring-1 ring-white/15 hover:bg-slate-700 cursor-pointer"
              >
                {lang === 'ar' ? 'سكيب الشوط الثاني' : 'Sim 2nd Half'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Goal Celebration Overlay */}
      {hud.phase === 'celebrating' && (
        <div className="absolute inset-x-0 bottom-8 z-30 flex flex-col items-center gap-3 px-4">
          <div className="rounded-xl bg-slate-950/92 px-6 py-3 text-center ring-2 ring-amber-400 shadow-2xl">
            <p className="font-display text-2xl font-extrabold text-amber-300">
              {lang === 'ar' ? 'قووووووووول!' : 'GOAL!'}
            </p>
            <p className="mt-1 text-xs font-semibold text-white">
              {hud.lastScorerLabel} · {lang === 'ar' ? `هدفك #${careerGoalsBefore + hud.myGoals} في المسيرة` : `Career Goal #${careerGoalsBefore + hud.myGoals}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {(
              [
                ['siuuu', '1 · Siuuu!', '1 · احتفالية سييي!'],
                ['slide', '2 · Knee Slide', '2 · انزلاق على الركب'],
                ['roar', '3 · Crowd Roar', '3 · صرخة الجماهير'],
                ['flip', '4 · Backflip', '4 · شقلبة هوائية'],
              ] as Array<[CelebrationStyle, string, string]>
            ).map(([style, en, ar]) => (
              <button
                key={style}
                type="button"
                onClick={() => handleCelebrate(style)}
                className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  hud.celebrationStyle === style
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-900/92 text-white ring-1 ring-white/25 hover:bg-slate-800'
                }`}
              >
                {lang === 'ar' ? ar : en}
              </button>
            ))}
            <button
              type="button"
              onClick={() => actionsRef.current.continueAfterGoal()}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
            >
              {lang === 'ar' ? 'متابعة اللعب' : 'Kick Off'}
            </button>
          </div>
        </div>
      )}

      {/* Opponent / Teammate Goal Banner */}
      {(hud.phase === 'goal_conceded' || hud.phase === 'teammate_goal') && (
        <div className="pointer-events-none absolute inset-x-0 top-24 z-20 flex justify-center">
          <div className="rounded-xl bg-slate-950/92 px-6 py-3 text-center text-white ring-1 ring-white/25">
            <p className={`text-lg font-extrabold ${hud.phase === 'teammate_goal' ? 'text-emerald-400' : 'text-rose-400'}`}>
              {hud.phase === 'teammate_goal'
                ? lang === 'ar'
                  ? 'هدف لفريقك!'
                  : 'TEAM GOAL!'
                : lang === 'ar'
                  ? 'هدف في مرماك!'
                  : 'GOAL CONCEDED'}
            </p>
            <p className="mt-0.5 font-mono text-xs text-slate-300">{hud.lastScorerLabel}</p>
          </div>
        </div>
      )}

      {/* Bottom-Left 11v11 Tactical Radar */}
      <div className="pointer-events-none absolute bottom-4 left-4 z-20 flex flex-col gap-1.5">
        <canvas
          ref={radarRef}
          width={108}
          height={158}
          className="rounded-lg ring-1 ring-white/25 shadow-lg"
        />
        <div className="flex items-center gap-2 rounded-md bg-slate-950/88 px-2 py-1 font-mono text-[11px] tabular-nums text-white ring-1 ring-white/15">
          {isUserGk ? (
            <>
              <span className="text-cyan-300">SV:{hud.mySaves}</span>
              <span>G:{hud.myGoals}</span>
            </>
          ) : (
            <>
              <span>G:{hud.myGoals}</span>
              <span>A:{hud.myAssists}</span>
              <span>DRB:{hud.myDribbles}</span>
            </>
          )}
        </div>
      </div>

      {/* Bottom-Center Compact Action Dock */}
      {hud.phase === 'playing' && isReferee && (
        <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg bg-slate-950/90 px-3 py-1 text-[11px] font-extrabold text-yellow-300 ring-1 ring-yellow-400/50">
            <Gavel className="h-3.5 w-3.5" />
            <span>{lang === 'ar' ? 'وضع الحكم الغشاش — تحكّم بالقرارات واضرب أي لاعب!' : 'Crooked Referee Mode — Rig the match & slap anyone!'}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl bg-slate-950/92 px-3 py-2 ring-2 ring-yellow-400/40 shadow-lg">
            <button
              type="button"
              onClick={() => actionsRef.current.refAwardPenalty('home')}
              className="rounded-lg bg-emerald-500 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
            >
              {lang === 'ar' ? `بلنتي ${fixture.playerTeamShort} (1)` : `Pen ${fixture.playerTeamShort} (1)`}
            </button>
            <button
              type="button"
              onClick={() => actionsRef.current.refAwardPenalty('away')}
              className="rounded-lg bg-sky-500 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-sky-400 cursor-pointer whitespace-nowrap"
            >
              {lang === 'ar' ? `بلنتي ${fixture.opponentShort} (2)` : `Pen ${fixture.opponentShort} (2)`}
            </button>
            <button
              type="button"
              onClick={() => actionsRef.current.refAwardFreeKick('home')}
              className="rounded-lg bg-emerald-700 px-2.5 py-2 text-xs font-bold text-white hover:bg-emerald-600 cursor-pointer whitespace-nowrap"
            >
              {lang === 'ar' ? `فاول ${fixture.playerTeamShort} (3)` : `FK ${fixture.playerTeamShort} (3)`}
            </button>
            <button
              type="button"
              onClick={() => actionsRef.current.refAwardFreeKick('away')}
              className="rounded-lg bg-sky-700 px-2.5 py-2 text-xs font-bold text-white hover:bg-sky-600 cursor-pointer whitespace-nowrap"
            >
              {lang === 'ar' ? `فاول ${fixture.opponentShort} (4)` : `FK ${fixture.opponentShort} (4)`}
            </button>
            <button
              type="button"
              onClick={() => actionsRef.current.refBookClosest(false)}
              className="rounded-lg bg-yellow-400 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-yellow-300 cursor-pointer whitespace-nowrap"
            >
              {lang === 'ar' ? 'صفراء (Y)' : 'Yellow (Y)'}
            </button>
            <button
              type="button"
              onClick={() => actionsRef.current.refBookClosest(true)}
              className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-rose-500 cursor-pointer whitespace-nowrap"
            >
              {lang === 'ar' ? 'طرد (U)' : 'Red (U)'}
            </button>
            <button
              type="button"
              onClick={() => actionsRef.current.triggerSlap()}
              disabled={hud.slapCd > 0}
              className={`flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                hud.slapCd > 0 ? 'bg-slate-800 text-slate-400' : 'bg-orange-500 text-slate-950 hover:bg-orange-400'
              }`}
            >
              <Hand className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'كف / ضرب (G)' : 'Slap (G)'}</span>
            </button>
            <button
              type="button"
              onClick={() => actionsRef.current.triggerSlide()}
              disabled={hud.slideCd > 0}
              className={`flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
                hud.slideCd > 0 ? 'bg-slate-800 text-slate-400' : 'bg-cyan-600 text-white hover:bg-cyan-500'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'زحلقة (T)' : 'Slide (T)'}</span>
            </button>
          </div>
          <p className="rounded bg-slate-950/75 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
            {lang === 'ar'
              ? 'WASD حركة · ماوس / I-K فوق وتحت · 1/2 بلنتي لأي فريق · 3/4 فاول · Y صفراء · U طرد · G كف · T زحلقة'
              : 'WASD move · Mouse / I-K look · 1/2 Penalty · 3/4 Free Kick · Y Yellow · U Red · G Slap · T Slide'}
          </p>
        </div>
      )}

      {hud.phase === 'playing' && !isReferee && isUserGk && (
        <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg bg-slate-950/90 px-3 py-1 text-[11px] font-extrabold text-cyan-300 ring-1 ring-cyan-400/50">
            <span>{lang === 'ar' ? `وضع حارس المرمى 🧤 · التصديات: ${hud.mySaves}` : `Goalkeeper Mode 🧤 · Saves: ${hud.mySaves}`}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl bg-slate-950/92 px-3 py-2 ring-2 ring-cyan-400/40 shadow-lg">
            <button
              type="button"
              onClick={() => actionsRef.current.gkDive(-1)}
              className="rounded-lg bg-sky-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-sky-500 cursor-pointer whitespace-nowrap"
            >
              {lang === 'ar' ? '⬅️ طيران يسار (Z)' : '⬅️ Dive Left (Z)'}
            </button>
            <button
              type="button"
              onClick={() => actionsRef.current.gkCatch()}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
            >
              <Hand className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'امسك الكرة (E)' : 'Catch (E)'}</span>
            </button>
            <button
              type="button"
              onClick={() => actionsRef.current.gkParry()}
              className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'إبعاد / تطيير (F)' : 'Parry Away (F)'}</span>
            </button>
            <button
              type="button"
              onClick={() => actionsRef.current.gkDive(1)}
              className="rounded-lg bg-sky-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-sky-500 cursor-pointer whitespace-nowrap"
            >
              {lang === 'ar' ? 'طيران يمين (C) ➡️' : 'Dive Right (C) ➡️'}
            </button>
            <button
              type="button"
              onClick={() => actionsRef.current.gkPunt()}
              className="flex items-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-orange-400 cursor-pointer whitespace-nowrap"
            >
              <Flame className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'شوت بعيد (Space)' : 'Long Punt (Space)'}</span>
            </button>
          </div>
          <p className="rounded bg-slate-950/75 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
            {lang === 'ar'
              ? 'A/D تحرك بالمرمى · E امسك الكرة · F طيرها بعيد · Z/C قفزة يسار/يمين · Space شوت بعيد (هدف نادر!)'
              : 'A/D move · E Catch · F Parry · Z/C Dive · Space Long Punt (rare GK goal!)'}
          </p>
        </div>
      )}

      {hud.phase === 'playing' && !isReferee && !isUserGk && (
        <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2">
          {/* Shot power bar while charging */}
          {hud.shotPower > 0 && (
            <div className="h-2.5 w-48 overflow-hidden rounded-full bg-slate-950/90 ring-1 ring-white/30">
              <div
                className="h-full bg-amber-400"
                style={{ width: `${hud.shotPower}%` }}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl bg-slate-950/92 px-3 py-2 ring-1 ring-white/20 shadow-lg">
            <button
              type="button"
              onClick={() => actionsRef.current.passOrCall()}
              className="flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer whitespace-nowrap"
            >
              {hud.hasBall ? <Send className="h-3.5 w-3.5" /> : <Hand className="h-3.5 w-3.5" />}
              <span>
                {hud.hasBall
                  ? lang === 'ar' ? 'مناولة (E)' : 'Pass (E)'
                  : lang === 'ar' ? 'اطلب الكرة (E)' : 'Call (E)'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => actionsRef.current.triggerDribble()}
              disabled={hud.dribbleCd > 0}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
                hud.dribbleCd > 0
                  ? 'bg-slate-800 text-slate-400'
                  : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {hud.dribbleCd > 0
                  ? `${hud.dribbleCd}s`
                  : lang === 'ar' ? 'مراوغة (F)' : 'Dribble (F)'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => actionsRef.current.triggerSlide()}
              disabled={hud.slideCd > 0}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
                hud.slideCd > 0
                  ? 'bg-slate-800 text-slate-400'
                  : 'bg-cyan-600 text-white hover:bg-cyan-500'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>
                {hud.slideCd > 0
                  ? `${hud.slideCd}s`
                  : lang === 'ar' ? 'زحلقة (T)' : 'Slide (T)'}
              </span>
            </button>
            {!hud.hasBall && (
              <button
                type="button"
                onClick={() => actionsRef.current.triggerSlap()}
                disabled={hud.slapCd > 0}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
                  hud.slapCd > 0
                    ? 'bg-slate-800 text-slate-400'
                    : 'bg-rose-600 text-white hover:bg-rose-500'
                }`}
              >
                <Hand className="h-3.5 w-3.5" />
                <span>
                  {hud.slapCd > 0
                    ? `${hud.slapCd}s`
                    : lang === 'ar' ? 'كف / ضرب (G)' : 'Slap (G)'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => actionsRef.current.triggerPowerShot()}
              disabled={hud.powerShotCd > 0 || hud.powerCharging}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                hud.powerCharging
                  ? 'bg-red-600 text-white'
                  : hud.powerShotCd > 0
                    ? 'bg-slate-800 text-slate-400'
                    : 'bg-orange-500 text-slate-950 hover:bg-orange-400'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>
                {hud.powerCharging
                  ? lang === 'ar' ? 'شحن... 🔥' : 'CHARGING!'
                  : hud.powerShotCd > 0
                    ? `${hud.powerShotCd}s`
                    : lang === 'ar' ? 'باور شوت (Q)' : 'Power (Q)'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => actionsRef.current.shootTap()}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
            >
              <Footprints className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'تسديد (Space)' : 'Shoot (Space)'}</span>
            </button>
          </div>
          <p className="rounded bg-slate-950/75 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
            {lang === 'ar'
              ? 'WASD حركة · ماوس / I-K فوق وتحت · Q باور شوت · E مناولة · F مراوغة · T زحلقة · G كف · Space تسديد'
              : 'WASD move · Mouse / I-K look up/down · Q Power Shot · E pass · F dribble · T slide · G slap · Space shoot'}
          </p>
        </div>
      )}

      {/* Bottom-Right Stamina & Match Info */}
      <div className="pointer-events-none absolute bottom-4 right-4 z-20 flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-2 rounded-lg bg-slate-950/88 px-3 py-2 ring-1 ring-white/15">
          <Zap className="h-3.5 w-3.5 text-amber-400" />
          <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-700">
            <div className="h-full bg-emerald-400" style={{ width: `${hud.stamina}%` }} />
          </div>
          <span className="font-mono text-xs tabular-nums text-white">{hud.stamina}%</span>
        </div>
        <div className="flex items-center gap-1.5 rounded-lg bg-slate-950/88 px-2.5 py-1 text-[11px] font-semibold text-slate-200 ring-1 ring-white/15">
          <Flag className="h-3 w-3 text-amber-400" />
          <span>{lang === 'ar' ? fixture.difficulty.labelAr : fixture.difficulty.labelEn}</span>
          <span>·</span>
          <span className="font-mono tabular-nums">{fixture.opponentRating}</span>
        </div>
      </div>
    </div>
  );
}
