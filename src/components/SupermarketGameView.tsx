import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CreditCard,
  DollarSign,
  DoorOpen,
  Laptop,
  Lock,
  Minus,
  Move,
  Package,
  Play,
  Plus,
  RotateCw,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
  Sun,
  Sunrise,
  Sunset,
  Tag,
  TrendingUp,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import type { Language } from '../types';
import { ProductIcon } from './supermarket/ProductIcon';
import {
  CASHIER_COST,
  EXPANSIONS,
  LICENSES,
  PRODUCTS,
  PRODUCT_BY_ID,
  RESTOCKER_COST,
  SHELF_UNITS,
  buildInitialShelves,
  defaultSave,
  loadSupermarketSave,
  priceMood,
  saveSupermarketState,
  xpForLevel,
  type DeliveryBoxState,
  type ProductDef,
  type ProductId,
  type ShelfSlotState,
  type SupermarketSave,
} from './supermarket/supermarketData';
import {
  createCardboardTexture,
  createConveyorTexture,
  createOpenSignTexture,
  createProductTexture,
  createRoadTexture,
  createScreenTexture,
  createSectionBannerTexture,
  createSidewalkTexture,
  createStoreSignTexture,
  createBrickFloorTexture,
  createBrickWallTexture,
  createWoodTexture,
} from './supermarket/supermarketTextures';

interface SupermarketGameViewProps {
  lang: Language;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onExit: () => void;
}

interface CustomerBasketItem {
  id: number;
  productId: ProductId;
  price: number;
  scanned: boolean;
}

interface CheckoutSession {
  customerId: number;
  customerName: string;
  items: CustomerBasketItem[];
  paymentType: 'card' | 'cash';
  tendered: number;
  changeGiven: number;
  total: number;
  allScanned: boolean;
}

interface DaySummary {
  day: number;
  revenue: number;
  cost: number;
  served: number;
  missed: number;
  xpGained: number;
}

interface CustomerRuntime {
  id: number;
  name: string;
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  bagMesh: THREE.Group;
  pos: THREE.Vector3;
  yaw: number;
  state: 'ENTERING' | 'BROWSING' | 'TO_CHECKOUT' | 'QUEUED' | 'LEAVING';
  target: THREE.Vector3;
  targetShelfId: string | null;
  waitTimer: number;
  basket: CustomerBasketItem[];
  walkPhase: number;
  wantsLeft: number;
  queueSlot: number;
  slapped?: boolean;
  slapVel?: THREE.Vector3;
  slapSpin?: THREE.Vector3;
  slapLife?: number;
}

// Lightweight Web Audio synth for tactile supermarket sounds
let smAudioCtx: AudioContext | null = null;
function getSmAudio(): AudioContext | null {
  try {
    if (!smAudioCtx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      smAudioCtx = new Ctx();
    }
    if (smAudioCtx.state === 'suspended') {
      void smAudioCtx.resume();
    }
    return smAudioCtx;
  } catch {
    return null;
  }
}

function playTone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.08, delay = 0) {
  const ctx = getSmAudio();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

const smSound = {
  beep: () => playTone(1680, 0.09, 'square', 0.06),
  pop: () => playTone(520, 0.08, 'triangle', 0.09),
  thud: () => playTone(140, 0.14, 'triangle', 0.12),
  chime: () => {
    playTone(660, 0.18, 'sine', 0.06, 0);
    playTone(880, 0.25, 'sine', 0.055, 0.12);
  },
  cash: () => {
    playTone(1046, 0.14, 'triangle', 0.09, 0);
    playTone(1318, 0.16, 'triangle', 0.09, 0.08);
    playTone(1568, 0.32, 'sine', 0.1, 0.16);
  },
  upgrade: () => {
    playTone(523, 0.14, 'triangle', 0.08, 0);
    playTone(659, 0.14, 'triangle', 0.08, 0.1);
    playTone(784, 0.16, 'triangle', 0.08, 0.2);
    playTone(1046, 0.36, 'sine', 0.09, 0.3);
  },
  slap: () => {
    playTone(190, 0.06, 'sawtooth', 0.18, 0);
    playTone(760, 0.08, 'square', 0.12, 0.01);
    playTone(340, 0.22, 'sine', 0.1, 0.05);
    playTone(980, 0.42, 'sine', 0.07, 0.08);
  },
  error: () => playTone(210, 0.18, 'sawtooth', 0.06),
};

const CUSTOMER_NAMES_AR = [
  'أحمد', 'سارة', 'عمر', 'ليلى', 'خالد', 'نورة', 'يوسف', 'مريم', 'طارق', 'دانا', 'فيصل', 'هند', 'كريم', 'ريما',
];
const CUSTOMER_NAMES_EN = [
  'Alex', 'Maya', 'Omar', 'Lina', 'Sam', 'Nora', 'Leo', 'Mina', 'Tariq', 'Dana', 'Zaid', 'Hana', 'Adam', 'Rita',
];
const SHIRT_COLORS = [0xef4444, 0x2563eb, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899, 0x0d9488, 0xea580c, 0x475569];
const PANTS_COLORS = [0x1e293b, 0x334155, 0x3b4d63, 0x44403c, 0x1e3a5f];
const SKIN_COLORS = [0xf1c27d, 0xe0ac69, 0xc68642, 0xf6d5b0, 0x8d5524];

const HAIR_COLORS = [0x1c1917, 0x3b2314, 0x5c3a21, 0x27272a, 0x713f12, 0x44403c];
const SHOE_COLORS = [0xf8fafc, 0x1e293b, 0x7c2d12, 0x334155, 0x14532d];

let _personShadowMat: THREE.MeshBasicMaterial | null = null;
let _personShadowGeo: THREE.CircleGeometry | null = null;
function getPersonShadowResources() {
  if (!_personShadowMat) {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
      grad.addColorStop(0, 'rgba(0,0,0,0.46)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(cv);
    _personShadowMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
  }
  if (!_personShadowGeo) {
    _personShadowGeo = new THREE.CircleGeometry(0.48, 22);
    _personShadowGeo.rotateX(-Math.PI / 2);
  }
  return { mat: _personShadowMat, geo: _personShadowGeo };
}

function buildPersonMesh(shirtHex: number, pantsHex: number, skinHex: number, apron = false) {
  const group = new THREE.Group();
  const shadowRes = getPersonShadowResources();
  const contactShadow = new THREE.Mesh(shadowRes.geo, shadowRes.mat);
  contactShadow.position.y = 0.018;
  group.add(contactShadow);
  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.62 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.82 });
  const shoeHex = apron ? 0x111827 : SHOE_COLORS[Math.floor(Math.random() * SHOE_COLORS.length)];
  const shoeMat = new THREE.MeshStandardMaterial({ color: shoeHex, roughness: 0.55 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 });
  const hairHex = HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)];
  const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.82 });

  // Articulated leg pivots at hip height (y = 0.80) so walking stride looks completely natural!
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.105, 0.80, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.074, 0.36, 12), pantsMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.058, 0.34, 12), pantsMat);
    calf.position.y = -0.52;
    calf.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.078, 0.23), shoeMat);
    shoe.position.set(0, -0.735, 0.045);
    shoe.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.024, 0.24), soleMat);
    sole.position.set(0, -0.785, 0.045);
    pivot.add(thigh, calf, shoe, sole);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Pelvis / hips & belt
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.19, 0.14, 14), pantsMat);
  hips.position.y = 0.82;
  hips.scale.set(1.06, 1, 0.72);
  hips.castShadow = true;
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.197, 0.197, 0.045, 14),
    new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.45 })
  );
  belt.position.y = 0.895;
  belt.scale.set(1.07, 1, 0.74);

  // Sculpted natural torso (tapered shoulders → waist)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.18, 0.50, 16), shirtMat);
  torso.position.y = 1.15;
  torso.scale.set(1.08, 1, 0.68);
  torso.castShadow = true;

  // Rounded shoulders cap
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), shirtMat);
  shoulders.position.y = 1.36;
  shoulders.scale.set(1.12, 0.36, 0.65);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.12, 12), skinMat);
  neck.position.y = 1.46;

  // Articulated arm pivots at shoulder height (y = 1.34)
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.255, 1.34, 0);
    const shoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), shirtMat);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.27, 10), shirtMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.24, 10), skinMat);
    forearm.position.y = -0.37;
    forearm.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), skinMat);
    hand.position.y = -0.51;
    hand.scale.set(0.88, 1.1, 0.72);
    pivot.add(shoulderJoint, upper, forearm, hand);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Head with natural oval proportions, ears, nose, expressive eyes, brows & gentle smile
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.63;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 16), skinMat);
  head.scale.set(0.92, 1.07, 0.96);
  head.castShadow = true;
  headGroup.add(head);

  const earGeo = new THREE.SphereGeometry(0.032, 8, 8);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.14, 0, -0.01);
  earL.scale.set(0.5, 1, 0.75);
  const earR = earL.clone();
  earR.position.x = 0.14;
  headGroup.add(earL, earR);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 8), skinMat);
  nose.position.set(0, -0.012, 0.145);
  nose.scale.set(0.75, 1.05, 1.1);
  headGroup.add(nose);

  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const irisMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const eyeGeo = new THREE.SphereGeometry(0.02, 8, 8);
  const irisGeo = new THREE.SphereGeometry(0.011, 8, 8);
  for (const s of [-1, 1]) {
    const sc = new THREE.Mesh(eyeGeo, scleraMat);
    sc.position.set(s * 0.052, 0.024, 0.13);
    sc.scale.set(1.05, 0.85, 0.5);
    const ir = new THREE.Mesh(irisGeo, irisMat);
    ir.position.set(s * 0.052, 0.024, 0.139);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.012, 0.012), hairMat);
    brow.position.set(s * 0.052, 0.056, 0.132);
    headGroup.add(sc, ir, brow);
  }
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.006, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x7f1d1d })
  );
  smile.position.set(0, -0.052, 0.132);
  smile.rotation.z = Math.PI;
  headGroup.add(smile);

  // Varied natural hairstyles
  const hairStyle = apron ? 0 : Math.floor(Math.random() * 3);
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.162, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.scale.set(0.95, 1.04, 1.0);
  hairCap.position.set(0, 0.022, -0.01);
  headGroup.add(hairCap);
  if (hairStyle === 1) {
    // Longer back hair / bob
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.12), hairMat);
    backHair.position.set(0, -0.04, -0.105);
    headGroup.add(backHair);
  } else if (hairStyle === 2) {
    // Stylish hair bun
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), hairMat);
    bun.position.set(0, 0.08, -0.16);
    headGroup.add(bun);
  }

  // Stylish shopping bag with handle (shown once shopper picks items)
  const bagMesh = new THREE.Group();
  const bagBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.28, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 })
  );
  const bagHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.012, 6, 12, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
  );
  bagHandle.position.y = 0.14;
  bagMesh.add(bagBody, bagHandle);
  bagMesh.position.set(0.02, -0.62, 0.05);
  bagMesh.visible = false;
  rightArm.add(bagMesh);

  if (apron) {
    const apronMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.54, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.62 })
    );
    apronMesh.position.set(0, 1.0, 0.145);
    group.add(apronMesh);
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.12, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.6 })
    );
    pocket.position.set(0, 0.94, 0.165);
    group.add(pocket);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.165, 0.09, 16),
      new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.55 })
    );
    cap.position.set(0, 0.14, 0);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.02, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.5 })
    );
    visor.position.set(0, 0.105, 0.155);
    headGroup.add(cap, visor);
  }

  group.add(leftLeg, rightLeg, hips, belt, torso, shoulders, neck, leftArm, rightArm, headGroup);
  return { group, leftLeg, rightLeg, leftArm, rightArm, bagMesh };
}

function buildProductGeometry(p: ProductDef): THREE.BufferGeometry {
  const [w, h, d] = p.size;
  if (p.shape === 'bottle') {
    return new THREE.CylinderGeometry(w * 0.42, w * 0.46, h, 10);
  }
  if (p.shape === 'jar') {
    return new THREE.CylinderGeometry(w * 0.44, w * 0.48, h, 10);
  }
  if (p.shape === 'loaf') {
    return new THREE.BoxGeometry(w, h, d);
  }
  return new THREE.BoxGeometry(w, h, d);
}

const fmt = (n: number) => `$${n.toFixed(2)}`;
const fmtTime = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = Math.floor(mins % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

export function SupermarketGameView({
  lang,
  soundEnabled,
  onToggleSound,
  onExit,
}: SupermarketGameViewProps) {
  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;
  const mountRef = useRef<HTMLDivElement | null>(null);

  const initialSave = useMemo(() => loadSupermarketSave(), []);

  // UI React states (lightweight snapshots)
  const [started, setStarted] = useState(false);
  const [cash, setCash] = useState(initialSave.cash);
  const [day, setDay] = useState(initialSave.day);
  const [xp, setXp] = useState(initialSave.xp);
  const [level, setLevel] = useState(initialSave.level);
  const [storeExpansion, setStoreExpansion] = useState(initialSave.storeExpansion);
  const [unlockedLicenses, setUnlockedLicenses] = useState<number[]>(initialSave.unlockedLicenses);
  const [hasCashier, setHasCashier] = useState(initialSave.hasCashier);
  const [hasRestocker, setHasRestocker] = useState(initialSave.hasRestocker);
  const [prices, setPrices] = useState<Record<ProductId, number>>(initialSave.prices);
  const [storeOpen, setStoreOpen] = useState(true);
  const [clockText, setClockText] = useState('06:30');
  const [dayProgressPct, setDayProgressPct] = useState(0);
  const [queueCount, setQueueCount] = useState(0);
  const [boxCount, setBoxCount] = useState(initialSave.boxes.length);
  const [carriedInfo, setCarriedInfo] = useState<{ productId: ProductId; qty: number } | null>(null);
  const [prompt, setPrompt] = useState<{ key: string; text: string; action: string; productId?: ProductId } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [tabletOpen, setTabletOpen] = useState(false);
  const [tabletTab, setTabletTab] = useState<'order' | 'prices' | 'upgrade' | 'staff'>('order');
  const [checkout, setCheckout] = useState<CheckoutSession | null>(null);
  const [daySummary, setDaySummary] = useState<DaySummary | null>(null);
  const [moveMode, setMoveMode] = useState(false);
  const [movingShelfId, setMovingShelfId] = useState<string | null>(null);
  const [isSprinting, setIsSprinting] = useState(false);
  const [storeRating, setStoreRating] = useState(4.6);
  const [stockSnapshot, setStockSnapshot] = useState<Record<ProductId, number>>(() => {
    const out = {} as Record<ProductId, number>;
    for (const p of PRODUCTS) out[p.id] = 0;
    return out;
  });

  // Refs for 3D loop (zero stale closures!)
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const langRef = useRef(lang);
  langRef.current = lang;
  const startedRef = useRef(started);
  startedRef.current = started;
  const tabletRef = useRef(tabletOpen);
  tabletRef.current = tabletOpen;
  const checkoutRef = useRef<CheckoutSession | null>(checkout);
  checkoutRef.current = checkout;
  const summaryRef = useRef<DaySummary | null>(daySummary);
  summaryRef.current = daySummary;
  const moveModeRef = useRef(moveMode);
  moveModeRef.current = moveMode;
  const movingShelfRef = useRef<string | null>(movingShelfId);
  movingShelfRef.current = movingShelfId;
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const gameRef = useRef<{
    save: SupermarketSave;
    shelves: ShelfSlotState[];
    boxes: DeliveryBoxState[];
    carried: { productId: ProductId; qty: number } | null;
    storeOpen: boolean;
    clockMins: number;
    sunsetWarned: boolean;
    dayRevenue: number;
    dayCost: number;
    dayServed: number;
    dayMissed: number;
    dayXp: number;
    nextBoxId: number;
    nextCustId: number;
    customers: CustomerRuntime[];
    spawnTimer: number;
    cashierTimer: number;
    restockerTimer: number;
    dirtyShelves: boolean;
    dirtyBoxes: boolean;
    dirtySign: boolean;
    dirtyExpansion: boolean;
    dirtyStaff: boolean;
    actionFn: {
      interact?: () => void;
      fastStock?: () => void;
      dropBox?: () => void;
      openCheckout?: () => void;
      toggleOpen?: () => void;
      toggleMoveMode?: () => void;
      rotateShelf?: () => void;
      slapCustomer?: () => void;
      syncSave?: () => void;
      refreshStock?: () => void;
    };
  }>({
    save: initialSave,
    shelves: buildInitialShelves().map((s) => {
      const saved = initialSave.shelves.find((ss) => ss.id === s.id);
      return saved ? { ...s, productId: saved.productId, count: Math.min(s.maxCount, Math.max(0, saved.count)) } : s;
    }),
    boxes: [...initialSave.boxes],
    carried: null,
    storeOpen: true,
    clockMins: 6.5 * 60, // 06:30 Sunrise!
    sunsetWarned: false,
    dayRevenue: 0,
    dayCost: 0,
    dayServed: 0,
    dayMissed: 0,
    dayXp: 0,
    nextBoxId: initialSave.boxes.reduce((m, b) => Math.max(m, b.id), 10) + 1,
    nextCustId: 1,
    customers: [],
    spawnTimer: 6.0,
    cashierTimer: 0,
    restockerTimer: 0,
    dirtyShelves: true,
    dirtyBoxes: true,
    dirtySign: true,
    dirtyExpansion: true,
    dirtyStaff: true,
    actionFn: {},
  });

  const persistNow = useCallback(() => {
    const g = gameRef.current;
    g.save.shelves = g.shelves.map((s) => ({ id: s.id, productId: s.productId, count: s.count }));
    g.save.boxes = g.boxes.map((b) => ({ ...b }));
    saveSupermarketState(g.save);
  }, []);

  const syncStockCounts = useCallback(() => {
    const g = gameRef.current;
    const out = {} as Record<ProductId, number>;
    for (const p of PRODUCTS) out[p.id] = 0;
    for (const s of g.shelves) {
      if (s.expansionLevel <= g.save.storeExpansion && s.productId) {
        out[s.productId] += s.count;
      }
    }
    setStockSnapshot(out);
    setBoxCount(g.boxes.length);
  }, []);

  const grantCash = useCallback(
    (delta: number, isRevenue = false) => {
      const g = gameRef.current;
      g.save.cash = Math.max(0, Math.round((g.save.cash + delta) * 100) / 100);
      if (isRevenue && delta > 0) {
        g.dayRevenue = Math.round((g.dayRevenue + delta) * 100) / 100;
        g.save.totalRevenue = Math.round((g.save.totalRevenue + delta) * 100) / 100;
      } else if (delta < 0) {
        g.dayCost = Math.round((g.dayCost + Math.abs(delta)) * 100) / 100;
      }
      setCash(g.save.cash);
      persistNow();
    },
    [persistNow]
  );

  const grantXp = useCallback(
    (amount: number) => {
      const g = gameRef.current;
      g.save.xp += amount;
      g.dayXp += amount;
      let leveled = false;
      while (g.save.xp >= xpForLevel(g.save.level)) {
        g.save.xp -= xpForLevel(g.save.level);
        g.save.level += 1;
        leveled = true;
      }
      setXp(g.save.xp);
      setLevel(g.save.level);
      if (leveled) {
        if (soundRef.current) smSound.upgrade();
        showToast(
          langRef.current === 'ar'
            ? `مبروك! وصل محلك للمستوى ${g.save.level}`
            : `Level Up! Store reached Level ${g.save.level}`
        );
      }
      persistNow();
    },
    [persistNow, showToast]
  );

  // Order box from MarketOS
  const orderProduct = useCallback(
    (productId: ProductId) => {
      const g = gameRef.current;
      const p = PRODUCT_BY_ID[productId];
      if (!g.save.unlockedLicenses.includes(p.licenseTier)) return;
      if (g.save.cash < p.boxCost) {
        if (soundRef.current) smSound.error();
        showToast(isAr ? 'رصيدك لا يكفي لشراء الصندوق!' : 'Not enough cash for this box!');
        return;
      }
      grantCash(-p.boxCost, false);
      // Place delivery boxes in a clean non-overlapping grid on the yellow delivery pad
      let bx = -5.1;
      let bz = 7.0;
      for (let slot = 0; slot < 24; slot++) {
        const col = slot % 6;
        const row = Math.floor(slot / 6);
        const candX = -5.2 + col * 0.86;
        const candZ = 6.9 + row * 0.82;
        const occupied = g.boxes.some((eb) => Math.hypot(eb.x - candX, eb.z - candZ) < 0.62);
        if (!occupied) {
          bx = candX;
          bz = candZ;
          break;
        }
      }
      g.boxes.push({
        id: g.nextBoxId++,
        productId,
        qty: p.boxQty,
        x: bx,
        z: bz,
      });
      g.dirtyBoxes = true;
      setBoxCount(g.boxes.length);
      if (soundRef.current) smSound.thud();
      showToast(
        isAr
          ? `وصل صندوق ${p.nameAr} (×${p.boxQty}) أمام باب المحل!`
          : `${p.nameEn} box (×${p.boxQty}) delivered outside!`
      );
      persistNow();
    },
    [grantCash, isAr, persistNow, showToast]
  );

  // Change price in MarketOS
  const adjustPrice = useCallback(
    (productId: ProductId, delta: number) => {
      const g = gameRef.current;
      const next = Math.max(0.5, Math.min(99, Math.round((g.save.prices[productId] + delta) * 4) / 4));
      g.save.prices[productId] = next;
      setPrices({ ...g.save.prices });
      if (soundRef.current) smSound.pop();
      persistNow();
    },
    [persistNow]
  );

  const buyLicense = useCallback(
    (tier: number) => {
      const g = gameRef.current;
      const lic = LICENSES.find((l) => l.tier === tier);
      if (!lic || g.save.unlockedLicenses.includes(tier)) return;
      if (g.save.level < lic.requiredLevel) {
        if (soundRef.current) smSound.error();
        showToast(isAr ? `تحتاج مستوى المحل ${lic.requiredLevel}` : `Requires Store Level ${lic.requiredLevel}`);
        return;
      }
      if (g.save.cash < lic.cost) {
        if (soundRef.current) smSound.error();
        showToast(isAr ? 'رصيدك غير كافٍ!' : 'Not enough cash!');
        return;
      }
      grantCash(-lic.cost, false);
      g.save.unlockedLicenses.push(tier);
      setUnlockedLicenses([...g.save.unlockedLicenses]);
      grantXp(45);
      if (soundRef.current) smSound.upgrade();
      showToast(isAr ? `تم فتح ${lic.nameAr}!` : `Unlocked ${lic.nameEn}!`);
      persistNow();
    },
    [grantCash, grantXp, isAr, persistNow, showToast]
  );

  const buyExpansion = useCallback(
    (expLevel: number) => {
      const g = gameRef.current;
      const exp = EXPANSIONS.find((e) => e.level === expLevel);
      if (!exp || g.save.storeExpansion >= expLevel) return;
      if (expLevel !== g.save.storeExpansion + 1) {
        showToast(isAr ? 'اشترِ التوسعة السابقة أولاً!' : 'Buy previous expansion first!');
        return;
      }
      if (g.save.level < exp.requiredLevel) {
        if (soundRef.current) smSound.error();
        showToast(isAr ? `تحتاج مستوى المحل ${exp.requiredLevel}` : `Requires Store Level ${exp.requiredLevel}`);
        return;
      }
      if (g.save.cash < exp.cost) {
        if (soundRef.current) smSound.error();
        showToast(isAr ? 'رصيدك غير كافٍ للتوسعة!' : 'Not enough cash to expand!');
        return;
      }
      grantCash(-exp.cost, false);
      g.save.storeExpansion = expLevel;
      setStoreExpansion(expLevel);
      g.dirtyExpansion = true;
      g.dirtyShelves = true;
      grantXp(90);
      if (soundRef.current) smSound.upgrade();
      showToast(isAr ? `تمت ${exp.nameAr}! ظهرت رفوف جديدة في المحل` : `${exp.nameEn} unlocked! New shelves added`);
      persistNow();
    },
    [grantCash, grantXp, isAr, persistNow, showToast]
  );

  const hireStaff = useCallback(
    (role: 'cashier' | 'restocker') => {
      const g = gameRef.current;
      const cost = role === 'cashier' ? CASHIER_COST : RESTOCKER_COST;
      if (role === 'cashier' && g.save.hasCashier) return;
      if (role === 'restocker' && g.save.hasRestocker) return;
      if (g.save.cash < cost) {
        if (soundRef.current) smSound.error();
        showToast(isAr ? 'رصيدك غير كافٍ للتوظيف!' : 'Not enough cash to hire!');
        return;
      }
      grantCash(-cost, false);
      if (role === 'cashier') {
        g.save.hasCashier = true;
        setHasCashier(true);
      } else {
        g.save.hasRestocker = true;
        setHasRestocker(true);
      }
      g.dirtyStaff = true;
      grantXp(60);
      if (soundRef.current) smSound.upgrade();
      showToast(
        role === 'cashier'
          ? isAr ? 'تم توظيف الكاشير! سيساعدك على المحاسبة تلقائياً.' : 'Cashier hired! Auto-checkout active.'
          : isAr ? 'تم توظيف عامل الترتيب! سيملأ الرفوف من الصناديق.' : 'Restocker hired! Auto-restocking active.'
      );
      persistNow();
    },
    [grantCash, grantXp, isAr, persistNow, showToast]
  );

  const finishCheckoutSale = useCallback(
    (session: CheckoutSession) => {
      const g = gameRef.current;
      const cust = g.customers.find((c) => c.id === session.customerId);
      if (cust) {
        cust.state = 'LEAVING';
        cust.target.set(0, 0, 12);
        cust.bagMesh.visible = true;
        cust.basket = [];
        // Re-index queue straight back behind each other along -X axis
        g.customers
          .filter((c) => !c.slapped && (c.state === 'QUEUED' || c.state === 'TO_CHECKOUT'))
          .sort((a, b) => a.queueSlot - b.queueSlot)
          .forEach((c, idx) => {
            c.queueSlot = idx;
            c.target.set(Math.max(-6.2, 1.75 - idx * 1.15), 0, 3.2);
          });
      }
      grantCash(session.total, true);
      g.save.totalCustomers += 1;
      g.dayServed += 1;
      grantXp(12 + session.items.length * 4);
      if (soundRef.current) smSound.cash();
      setCheckout(null);
      showToast(
        isAr
          ? `تم البيع! +${fmt(session.total)}`
          : `Sale complete! +${fmt(session.total)}`
      );
    },
    [grantCash, grantXp, isAr, showToast]
  );

  const scanItem = useCallback((itemId: number) => {
    setCheckout((prev) => {
      if (!prev) return null;
      const nextItems = prev.items.map((it) => (it.id === itemId ? { ...it, scanned: true } : it));
      const allScanned = nextItems.every((it) => it.scanned);
      if (soundRef.current) smSound.beep();
      return { ...prev, items: nextItems, allScanned };
    });
  }, []);

  const scanNextItem = useCallback(() => {
    setCheckout((prev) => {
      if (!prev || prev.allScanned) return prev;
      const idx = prev.items.findIndex((it) => !it.scanned);
      if (idx === -1) return prev;
      const nextItems = prev.items.map((it, i) => (i === idx ? { ...it, scanned: true } : it));
      const allScanned = nextItems.every((it) => it.scanned);
      if (soundRef.current) smSound.beep();
      return { ...prev, items: nextItems, allScanned };
    });
  }, []);

  const addChange = useCallback((amount: number) => {
    setCheckout((prev) => {
      if (!prev || !prev.allScanned) return prev;
      const nextGiven = Math.round((prev.changeGiven + amount) * 100) / 100;
      if (soundRef.current) smSound.pop();
      return { ...prev, changeGiven: nextGiven };
    });
  }, []);

  const startNextDay = useCallback(() => {
    const g = gameRef.current;
    g.save.day += 1;
    g.save.daysOpen += 1;
    g.clockMins = 6.5 * 60; // Fresh 06:30 Sunrise!
    g.sunsetWarned = false;
    g.dayRevenue = 0;
    g.dayCost = 0;
    g.dayServed = 0;
    g.dayMissed = 0;
    g.dayXp = 0;
    g.storeOpen = true;
    g.dirtySign = true;
    // Clear lingering customers cleanly for the new morning
    g.customers.forEach((c) => c.group.parent?.remove(c.group));
    g.customers.length = 0;
    g.spawnTimer = 6.0;
    setQueueCount(0);
    setDay(g.save.day);
    setStoreOpen(true);
    setClockText('06:30');
    setDayProgressPct(0);
    setDaySummary(null);
    persistNow();
    showToast(isAr ? `أشرقت الشمس! بدأ اليوم ${g.save.day}` : `Sunrise! Day ${g.save.day} has begun`);
  }, [isAr, persistNow, showToast]);

  const endDayNow = useCallback(() => {
    const g = gameRef.current;
    g.storeOpen = false;
    g.dirtySign = true;
    setStoreOpen(false);
    document.exitPointerLock?.();
    setCheckout(null);
    setTabletOpen(false);
    setDaySummary({
      day: g.save.day,
      revenue: g.dayRevenue,
      cost: g.dayCost,
      served: g.dayServed,
      missed: g.dayMissed,
      xpGained: g.dayXp,
    });
  }, []);

  const resetProgress = useCallback(() => {
    const def = defaultSave();
    const g = gameRef.current;
    g.save = def;
    g.shelves = buildInitialShelves();
    g.boxes = [...def.boxes];
    g.carried = null;
    g.clockMins = 6.5 * 60;
    g.sunsetWarned = false;
    g.storeOpen = true;
    g.customers.forEach((c) => c.group.parent?.remove(c.group));
    g.customers.length = 0;
    g.spawnTimer = 6.0;
    g.dirtyShelves = true;
    g.dirtyBoxes = true;
    g.dirtyExpansion = true;
    g.dirtyStaff = true;
    g.dirtySign = true;
    setCash(def.cash);
    setDay(def.day);
    setXp(def.xp);
    setLevel(def.level);
    setStoreExpansion(def.storeExpansion);
    setUnlockedLicenses(def.unlockedLicenses);
    setHasCashier(false);
    setHasRestocker(false);
    setPrices(def.prices);
    setCarriedInfo(null);
    setStoreOpen(true);
    setClockText('06:30');
    setDayProgressPct(0);
    setStoreRating(4.6);
    setQueueCount(0);
    setDaySummary(null);
    saveSupermarketState(def);
    syncStockCounts();
    showToast(isAr ? 'تمت إعادة تشغيل المحل من البداية.' : 'Supermarket reset to Day 1.');
  }, [isAr, showToast, syncStockCounts]);

  // ── Keyboard shortcuts for Checkout & Tablet ───────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Tab' && startedRef.current && !daySummary) {
        e.preventDefault();
        setCheckout(null);
        setTabletOpen((o) => {
          const next = !o;
          if (next) document.exitPointerLock?.();
          return next;
        });
      }
      if (e.code === 'Escape') {
        if (tabletRef.current) setTabletOpen(false);
        if (checkoutRef.current) setCheckout(null);
      }
      if (e.code === 'Space' && checkoutRef.current) {
        e.preventDefault();
        scanNextItem();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [daySummary, scanNextItem]);

  // ── Main Three.js 3D Supermarket World & Loop ─────────────────────────────
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const g = gameRef.current;
    syncStockCounts();

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.FogExp2(0xc7e3f5, 0.011);

    // Build crisp procedural environment reflections for glossy tiles, glass & metal shelves
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0xdbeafe);
    const envCeiling = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    envCeiling.position.y = 8;
    envCeiling.rotation.x = Math.PI / 2;
    envScene.add(envCeiling);
    const envFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.MeshBasicMaterial({ color: 0xdfd8c8 })
    );
    envFloor.position.y = -4;
    envFloor.rotation.x = -Math.PI / 2;
    envScene.add(envFloor);
    const envTarget = pmrem.fromScene(envScene, 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(68, width / height, 0.1, 140);
    const playerPos = new THREE.Vector3(0, 1.68, 3.6);
    let yaw = 0.25;
    let pitch = -0.04;
    const camEuler = new THREE.Euler(0, 0, 0, 'YXZ');

    // Lights (Daylight sun + warm interior LED glow)
    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0x9ca3af, 0.85);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.55);
    sun.position.set(14, 18, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 65;
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 14;
    sun.shadow.camera.bottom = -14;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const interiorLights: THREE.PointLight[] = [];
    for (const lx of [-4.4, 0.4, 4.8]) {
      for (const lz of [-3.2, 2.2]) {
        const pl = new THREE.PointLight(0xfff5e4, 15.5, 19, 1.45);
        pl.position.set(lx, 3.82, lz);
        scene.add(pl);
        interiorLights.push(pl);
      }
    }
    const centerFill = new THREE.PointLight(0xfffbeb, 11.5, 18, 1.5);
    centerFill.position.set(0.3, 3.7, -0.3);
    scene.add(centerFill);
    interiorLights.push(centerFill);

    // Procedural PBR Textures cache
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    const { map: brickFloorMap, roughnessMap: brickFloorRough } = createBrickFloorTexture();
    track(brickFloorMap);
    track(brickFloorRough);
    const woodTex = track(createWoodTexture());
    const sideWallBrickTex = track(
      createBrickWallTexture(
        ['#b36348', '#a4563d', '#bf6e52', '#994e37', '#ac5c43', '#b8664b'],
        '#d8ccba',
        '#5a3924',
        3.8,
        1.35
      )
    );
    const backWallBrickTex = track(
      createBrickWallTexture(
        ['#9e4836', '#8d3f2f', '#ae543f', '#823728', '#984433', '#a64d3a'],
        '#d4c7b5',
        '#1f4d36',
        4.8,
        1.35
      )
    );
    const sidewalkTex = track(createSidewalkTexture());
    const roadTex = track(createRoadTexture());
    const conveyorTex = track(createConveyorTexture());
    const signTex = track(createStoreSignTexture('SUPER MARKET', 'FRESH BREAD • DAILY GROCERIES • BEST PRICES', '#0f5132', '#facc15'));
    const openTexTrue = track(createOpenSignTexture(true));
    const openTexFalse = track(createOpenSignTexture(false));
    const registerScreenTex = track(createScreenTexture('REGISTER 01', 'READY'));
    const pcScreenTex = track(createScreenTexture('MarketOS', 'PRESS [E]'));

    const productTexMap = {} as Record<ProductId, THREE.CanvasTexture>;
    const cardboardTexMap = {} as Record<ProductId, THREE.CanvasTexture>;
    const productGeoMap = {} as Record<ProductId, THREE.BufferGeometry>;
    const productMatMap = {} as Record<ProductId, THREE.MeshStandardMaterial>;
    for (const p of PRODUCTS) {
      const pTex = track(createProductTexture(p));
      const cTex = track(createCardboardTexture(p));
      productTexMap[p.id] = pTex;
      cardboardTexMap[p.id] = cTex;
      productGeoMap[p.id] = track(buildProductGeometry(p));
      productMatMap[p.id] = track(new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.42, metalness: 0.05 }));
    }

    // ── Store Floor, Walls & Ceiling ─────────────────────────────────────────
    const floor = new THREE.Mesh(
      track(new THREE.PlaneGeometry(15.4, 11.8)),
      track(
        new THREE.MeshStandardMaterial({
          map: brickFloorMap,
          roughnessMap: brickFloorRough,
          roughness: 0.62,
          metalness: 0.04,
        })
      )
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0.3, 0, -0.25);
    floor.receiveShadow = true;
    scene.add(floor);

    // Ceiling
    const ceiling = new THREE.Mesh(
      track(new THREE.PlaneGeometry(15.6, 12.0)),
      track(new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.92 }))
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0.3, 4.2, -0.25);
    scene.add(ceiling);

    // Framed suspended overhead LED light fixtures
    const fixtureFrameGeo = track(new THREE.BoxGeometry(2.85, 0.08, 0.68));
    const fixtureFrameMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 }));
    const ledGeo = track(new THREE.BoxGeometry(2.65, 0.05, 0.52));
    const ledMat = track(new THREE.MeshBasicMaterial({ color: 0xfff8e7 }));
    const rodGeo = track(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 6));
    const rodMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.7 }));
    for (const lx of [-4.4, 0.4, 4.8]) {
      for (const lz of [-3.3, 0.0, 2.9]) {
        const frame = new THREE.Mesh(fixtureFrameGeo, fixtureFrameMat);
        frame.position.set(lx, 3.98, lz);
        scene.add(frame);

        const panel = new THREE.Mesh(ledGeo, ledMat);
        panel.position.set(lx, 3.93, lz);
        scene.add(panel);

        const rodL = new THREE.Mesh(rodGeo, rodMat);
        rodL.position.set(lx - 1.0, 4.1, lz);
        scene.add(rodL);

        const rodR = new THREE.Mesh(rodGeo, rodMat);
        rodR.position.set(lx + 1.0, 4.1, lz);
        scene.add(rodR);
      }
    }

    // Back wall & Side walls (warm brick masonry)
    const backWall = new THREE.Mesh(
      track(new THREE.BoxGeometry(15.6, 4.2, 0.28)),
      track(new THREE.MeshStandardMaterial({ map: backWallBrickTex, roughness: 0.88 }))
    );
    backWall.position.set(0.3, 2.1, -6.05);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const leftWall = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.28, 4.2, 11.9)),
      track(new THREE.MeshStandardMaterial({ map: sideWallBrickTex, roughness: 0.88 }))
    );
    leftWall.position.set(-7.35, 2.1, -0.25);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.28, 4.2, 11.9)),
      track(new THREE.MeshStandardMaterial({ map: sideWallBrickTex, roughness: 0.88 }))
    );
    rightWall.position.set(7.95, 2.1, -0.25);
    rightWall.receiveShadow = true;
    scene.add(rightWall);

    // Section wall banners
    const bannerBakeryTex = track(createSectionBannerTexture('المخبز الطازج', 'FRESH BAKERY', '#92400e'));
    const bannerDairyTex = track(createSectionBannerTexture('الألبان والمشروبات', 'DAIRY & DRINKS', '#0369a1'));
    const bannerGroceryTex = track(createSectionBannerTexture('البقالة الفاخرة', 'FINE GROCERY', '#0f5132'));
    const addBanner = (tex: THREE.CanvasTexture, x: number, y: number, z: number, rotY = 0) => {
      const m = new THREE.Mesh(
        track(new THREE.PlaneGeometry(3.2, 0.7)),
        track(new THREE.MeshBasicMaterial({ map: tex }))
      );
      m.position.set(x, y, z);
      m.rotation.y = rotY;
      scene.add(m);
    };
    addBanner(bannerBakeryTex, -4.6, 3.25, -5.88);
    addBanner(bannerGroceryTex, 1.8, 3.25, -5.88);
    addBanner(bannerDairyTex, -7.18, 3.25, -0.6, Math.PI / 2);

    // Front Glass Storefront Wall (with doorway gap x: -1.6 .. +1.6)
    const glassMat = track(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.24,
      roughness: 0.08,
      metalness: 0.1,
      reflectivity: 0.9,
    }));
    const frameMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 }));

    const buildFrontPanel = (cx: number, w: number) => {
      const glass = new THREE.Mesh(track(new THREE.BoxGeometry(w, 3.0, 0.08)), glassMat);
      glass.position.set(cx, 2.0, 5.55);
      scene.add(glass);
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.55, 0.2)), frameMat);
      base.position.set(cx, 0.275, 5.55);
      scene.add(base);
      const top = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.65, 0.24)), frameMat);
      top.position.set(cx, 3.875, 5.55);
      scene.add(top);
    };
    buildFrontPanel(-4.5, 5.9);
    buildFrontPanel(4.75, 6.4);

    // Door frame header
    const doorHeader = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.7, 0.26)), frameMat);
    doorHeader.position.set(0, 3.85, 5.55);
    scene.add(doorHeader);

    // Automatic Sliding Glass Doors
    const doorLeft = new THREE.Mesh(track(new THREE.BoxGeometry(1.56, 3.4, 0.07)), glassMat);
    doorLeft.position.set(-0.79, 1.7, 5.55);
    const doorRight = new THREE.Mesh(track(new THREE.BoxGeometry(1.56, 3.4, 0.07)), glassMat);
    doorRight.position.set(0.79, 1.7, 5.55);
    const handleGeo = track(new THREE.BoxGeometry(0.05, 0.65, 0.14));
    const hL = new THREE.Mesh(handleGeo, frameMat);
    hL.position.set(0.62, -0.35, 0);
    doorLeft.add(hL);
    const hR = new THREE.Mesh(handleGeo, frameMat);
    hR.position.set(-0.62, -0.35, 0);
    doorRight.add(hR);
    scene.add(doorLeft, doorRight);

    // Big Outside Illuminated Store Sign
    const facadeSign = new THREE.Mesh(
      track(new THREE.BoxGeometry(11.6, 1.9, 0.24)),
      track(new THREE.MeshBasicMaterial({ map: signTex }))
    );
    facadeSign.position.set(0.3, 4.95, 5.75);
    scene.add(facadeSign);

    // Hanging OPEN / CLOSED Sign near entrance
    const openSignMat = track(new THREE.MeshBasicMaterial({ map: openTexTrue, side: THREE.DoubleSide }));
    const openSign = new THREE.Mesh(track(new THREE.PlaneGeometry(1.05, 0.52)), openSignMat);
    openSign.position.set(-2.35, 2.35, 5.42);
    scene.add(openSign);

    // ── Expanded City Neighborhood, Parking Lot, Park Plaza & Animated Traffic ──
    const farGround = new THREE.Mesh(
      track(new THREE.PlaneGeometry(180, 160)),
      track(new THREE.MeshStandardMaterial({ color: 0x5c942b, roughness: 0.96 }))
    );
    farGround.rotation.x = -Math.PI / 2;
    farGround.position.set(0, -0.1, 8);
    farGround.receiveShadow = true;
    scene.add(farGround);

    // Wide surrounding sidewalk / promenade around the entire supermarket building
    const sidewalk = new THREE.Mesh(
      track(new THREE.PlaneGeometry(78, 17)),
      track(new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.85 }))
    );
    sidewalk.rotation.x = -Math.PI / 2;
    sidewalk.position.set(0, -0.02, 1.8);
    sidewalk.receiveShadow = true;
    scene.add(sidewalk);

    // Back & side alley concrete apron around building exterior
    const backApron = new THREE.Mesh(
      track(new THREE.PlaneGeometry(34, 15)),
      track(new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.9 }))
    );
    backApron.rotation.x = -Math.PI / 2;
    backApron.position.set(0, -0.03, -9.5);
    backApron.receiveShadow = true;
    scene.add(backApron);

    // Wide Asphalt Boulevard (two lanes running across the whole map!)
    const road = new THREE.Mesh(
      track(new THREE.PlaneGeometry(130, 10.5)),
      track(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 }))
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, -0.05, 15.2);
    road.receiveShadow = true;
    scene.add(road);

    // Zebra Crosswalk directly in front of the supermarket door
    const stripeGeo = track(new THREE.PlaneGeometry(0.65, 8.8));
    const stripeMat = track(new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    for (let sx = -2.2; sx <= 2.2; sx += 1.1) {
      const st = new THREE.Mesh(stripeGeo, stripeMat);
      st.rotation.x = -Math.PI / 2;
      st.position.set(sx, -0.03, 15.2);
      scene.add(st);
    }

    // Opposite-side sidewalk + Park Plaza Courtyard
    const oppWalk = new THREE.Mesh(
      track(new THREE.PlaneGeometry(100, 18)),
      track(new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.88 }))
    );
    oppWalk.rotation.x = -Math.PI / 2;
    oppWalk.position.set(0, -0.02, 29.5);
    oppWalk.receiveShadow = true;
    scene.add(oppWalk);

    // Supermarket rooftop parapet & AC units (looks great when walking around outside!)
    const roofCap = new THREE.Mesh(
      track(new THREE.BoxGeometry(16.2, 0.55, 12.6)),
      track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 }))
    );
    roofCap.position.set(0.3, 4.42, -0.25);
    scene.add(roofCap);
    for (const ax of [-3.5, 2.2, 5.2]) {
      const ac = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.7, 0.72, 1.3)),
        track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.55, metalness: 0.3 }))
      );
      ac.position.set(ax, 5.05, -2.8);
      scene.add(ac);
    }

    // Painted yellow delivery zone outside front-left door
    const delPad = new THREE.Mesh(
      track(new THREE.PlaneGeometry(4.8, 2.2)),
      track(new THREE.MeshStandardMaterial({ color: 0xfacc15, transparent: true, opacity: 0.38, roughness: 0.9 }))
    );
    delPad.rotation.x = -Math.PI / 2;
    delPad.position.set(-3.3, 0.01, 7.6);
    scene.add(delPad);

    // East Parking Lot with white bays & 3 parked cars
    const lotFloor = new THREE.Mesh(
      track(new THREE.PlaneGeometry(14, 15.5)),
      track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.92 }))
    );
    lotFloor.rotation.x = -Math.PI / 2;
    lotFloor.position.set(17.5, -0.02, 1.8);
    lotFloor.receiveShadow = true;
    scene.add(lotFloor);
    const bayLineMat = track(new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    const bayLineGeo = track(new THREE.PlaneGeometry(4.6, 0.14));
    for (const bz of [-3.8, -0.6, 2.6, 5.8]) {
      const bl = new THREE.Mesh(bayLineGeo, bayLineMat);
      bl.rotation.x = -Math.PI / 2;
      bl.position.set(19.5, -0.01, bz);
      scene.add(bl);
    }

    // Reusable low-poly car builder
    const buildCarMesh = (bodyHex: number, headlightMat?: THREE.MeshBasicMaterial) => {
      const car = new THREE.Group();
      const body = new THREE.Mesh(
        track(new THREE.BoxGeometry(4.1, 0.85, 1.95)),
        track(new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.28, metalness: 0.45 }))
      );
      body.position.y = 0.68;
      body.castShadow = true;
      const cabin = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.25, 0.72, 1.7)),
        track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.75 }))
      );
      cabin.position.set(-0.2, 1.38, 0);
      const wheelGeo = track(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12));
      const wheelMat = track(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 }));
      for (const [wx, wz] of [[-1.3, 0.95], [1.3, 0.95], [-1.3, -0.95], [1.3, -0.95]]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, 0.36, wz);
        car.add(w);
      }
      if (headlightMat) {
        const hlGeo = track(new THREE.BoxGeometry(0.08, 0.2, 0.36));
        const hl1 = new THREE.Mesh(hlGeo, headlightMat);
        hl1.position.set(2.06, 0.72, 0.56);
        const hl2 = new THREE.Mesh(hlGeo, headlightMat);
        hl2.position.set(2.06, 0.72, -0.56);
        car.add(hl1, hl2);
      }
      car.add(body, cabin);
      return car;
    };

    const parkedSpecs: Array<[number, number, number, number]> = [
      [19.5, -2.2, Math.PI, 0xef4444],
      [19.5, 1.0, Math.PI, 0x2563eb],
      [19.5, 4.2, Math.PI, 0x10b981],
    ];
    for (const [cx, cz, cr, hex] of parkedSpecs) {
      const pc = buildCarMesh(hex);
      pc.position.set(cx, 0, cz);
      pc.rotation.y = cr;
      scene.add(pc);
    }

    // Animated passing traffic cars along the avenue!
    const headlightMat = track(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    const trafficCars: Array<{ group: THREE.Group; speed: number; minX: number; maxX: number }> = [];
    const carSpecs: Array<[number, number, number, number]> = [
      [-32, 12.8, 10.5, 0xf59e0b],
      [8, 12.8, 11.2, 0xe11d48],
      [30, 17.6, -10.8, 0x0ea5e9],
      [-14, 17.6, -12.0, 0xf8fafc],
    ];
    for (const [sx, sz, spd, hex] of carSpecs) {
      const c = buildCarMesh(hex, headlightMat);
      c.position.set(sx, 0, sz);
      c.rotation.y = spd > 0 ? 0 : Math.PI;
      scene.add(c);
      trafficCars.push({ group: c, speed: spd, minX: -58, maxX: 58 });
    }

    // Cozy City Park Plaza directly across the crosswalk (centered at x = 0, z = 28)
    const plazaGrass = new THREE.Mesh(
      track(new THREE.CircleGeometry(7.2, 32)),
      track(new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.92 }))
    );
    plazaGrass.rotation.x = -Math.PI / 2;
    plazaGrass.position.set(0, 0.01, 28);
    scene.add(plazaGrass);

    const fountainRim = new THREE.Mesh(
      track(new THREE.CylinderGeometry(2.4, 2.6, 0.55, 24)),
      track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 }))
    );
    fountainRim.position.set(0, 0.275, 28);
    fountainRim.castShadow = true;
    const fountainWater = new THREE.Mesh(
      track(new THREE.CylinderGeometry(2.05, 2.05, 0.48, 20)),
      track(new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.88 }))
    );
    fountainWater.position.set(0, 0.28, 28);
    const fountainPillar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.28, 0.42, 1.85, 14)),
      track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5 }))
    );
    fountainPillar.position.set(0, 0.95, 28);
    const fountainJet = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.45, 12, 10)),
      track(new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.82 }))
    );
    fountainJet.position.set(0, 2.15, 28);
    scene.add(fountainRim, fountainWater, fountainPillar, fountainJet);

    // Park benches facing the fountain
    const benchSeatMat = track(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 }));
    for (const [bx, bz, br] of [[-4.4, 28, Math.PI / 2], [4.4, 28, -Math.PI / 2], [0, 32.4, Math.PI]]) {
      const bench = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.14, 0.52)), benchSeatMat);
      bench.position.set(bx, 0.48, bz);
      bench.rotation.y = br;
      bench.castShadow = true;
      scene.add(bench);
    }

    // Lush trees all around the street, park, and backyard
    const trunkGeo = track(new THREE.CylinderGeometry(0.18, 0.26, 2.3, 8));
    const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
    const foliageGeo = track(new THREE.DodecahedronGeometry(1.45, 0));
    const foliageMat1 = track(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 }));
    const foliageMat2 = track(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.88 }));
    const treeCoords: Array<[number, number]> = [
      [-10.5, 9.2], [-17.5, 9.2], [-13.5, -2.5], [-13.5, -9.5], [10.5, 9.2],
      [25.5, 9.2], [25.5, -3.5], [4.5, -13], [-5.5, -13],
      [-8.5, 22.8], [8.5, 22.8], [-15.5, 29.5], [15.5, 29.5], [-6.5, 34.5], [6.5, 34.5],
    ];
    treeCoords.forEach(([tx, tz], idx) => {
      const tr = new THREE.Mesh(trunkGeo, trunkMat);
      tr.position.set(tx, 1.15, tz);
      tr.castShadow = true;
      const fo = new THREE.Mesh(foliageGeo, idx % 2 === 0 ? foliageMat1 : foliageMat2);
      fo.position.set(tx, 3.05, tz);
      fo.castShadow = true;
      scene.add(tr, fo);
    });

    // Street Lamps (auto-glow at sunset/evening!)
    const lampPoleMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.7 }));
    const lampGlobeMat = track(new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
    const streetLampLights: THREE.PointLight[] = [];
    for (const [lx, lz] of [[-8.5, 10.2], [8.5, 10.2], [-20, 10.2], [22, 10.2], [-8.5, 20.6], [8.5, 20.6]]) {
      const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.11, 4.8, 8)), lampPoleMat);
      pole.position.set(lx, 2.4, lz);
      const globe = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 10, 10)), lampGlobeMat);
      globe.position.set(lx, 4.95, lz);
      scene.add(pole, globe);
      if (Math.abs(lx) < 12) {
        const lpt = new THREE.PointLight(0xfde68a, 0, 14, 1.5);
        lpt.position.set(lx, 4.7, lz);
        scene.add(lpt);
        streetLampLights.push(lpt);
      }
    }

    // Neighboring themed shops across the boulevard (CAFÉ, PHARMACY, TECH, BAKERY)
    const shopDefs: Array<[number, number, number, string, string]> = [
      [-23, 27.5, 0xfef3c7, 'CAFÉ & COFFEE', '#78350f'],
      [-12.5, 27.5, 0xdcfce7, 'PHARMACY', '#065f46'],
      [13.5, 27.5, 0xe0e7ff, 'TECH STORE', '#1e3a8a'],
      [24.5, 27.5, 0xfce7f3, 'SWEET SHOP', '#9d174d'],
    ];
    shopDefs.forEach(([bx, bz, wallHex, title, awColor], idx) => {
      const h = 7.5 + (idx % 2) * 2.2;
      const bm = new THREE.Mesh(
        track(new THREE.BoxGeometry(8.8, h, 6.8)),
        track(new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.85 }))
      );
      bm.position.set(bx, h / 2, bz);
      bm.castShadow = true;
      const awning = new THREE.Mesh(
        track(new THREE.BoxGeometry(8.6, 0.55, 1.6)),
        track(new THREE.MeshStandardMaterial({ color: awColor, roughness: 0.65 }))
      );
      awning.position.set(bx, 3.1, bz - 3.9);
      const shopSign = new THREE.Mesh(
        track(new THREE.PlaneGeometry(7.2, 1.35)),
        track(new THREE.MeshBasicMaterial({ map: track(createStoreSignTexture(title, 'OPEN DAILY', awColor, '#fde047')) }))
      );
      shopSign.position.set(bx, 4.5, bz - 3.45);
      shopSign.rotation.y = Math.PI;
      scene.add(bm, awning, shopSign);
    });

    // Fluffy drifting sky clouds
    const cloudMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.86 }));
    const clouds: THREE.Group[] = [];
    for (let i = 0; i < 8; i++) {
      const cl = new THREE.Group();
      for (const [cx, cy, r] of [[-1.6, 0, 1.4], [0, 0.55, 1.9], [1.7, 0.1, 1.35]]) {
        const puff = new THREE.Mesh(track(new THREE.SphereGeometry(r, 8, 8)), cloudMat);
        puff.position.set(cx, cy, 0);
        cl.add(puff);
      }
      cl.position.set(-45 + i * 14, 24 + (i % 3) * 4, -10 + (i % 4) * 14);
      scene.add(cl);
      clouds.push(cl);
    }

    // ── Checkout Counter (Interactive Register) ──────────────────────────────
    const counterGroup = new THREE.Group();
    counterGroup.position.set(3.2, 0, 3.2);
    const counterBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.25, 0.94, 2.5)),
      track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }))
    );
    counterBody.position.y = 0.47;
    counterBody.castShadow = true;
    counterBody.receiveShadow = true;
    const belt = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.75, 0.06, 2.1)),
      track(new THREE.MeshStandardMaterial({ map: conveyorTex, roughness: 0.72 }))
    );
    belt.position.set(-0.18, 0.96, 0.1);
    const regBase = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.46, 0.16, 0.42)),
      track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.4 }))
    );
    regBase.position.set(0.28, 1.02, -0.58);
    const regScreen = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.42, 0.28, 0.05)),
      track(new THREE.MeshBasicMaterial({ map: registerScreenTex }))
    );
    regScreen.position.set(0.28, 1.28, -0.55);
    regScreen.rotation.y = Math.PI * 0.15;
    counterGroup.add(counterBody, belt, regBase, regScreen);
    scene.add(counterGroup);

    // ── Management Office PC Desk ───────────────────────────────────────────
    const pcGroup = new THREE.Group();
    pcGroup.position.set(6.4, 0, 4.15);
    const desk = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.6, 0.78, 0.85)),
      track(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.65 }))
    );
    desk.position.y = 0.39;
    desk.castShadow = true;
    const monitor = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.84, 0.5, 0.06)),
      track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 }))
    );
    monitor.position.set(0, 1.12, 0.1);
    const monFace = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.76, 0.42)),
      track(new THREE.MeshBasicMaterial({ map: pcScreenTex }))
    );
    monFace.position.set(0, 1.12, 0.065);
    monFace.rotation.y = Math.PI;
    pcGroup.add(desk, monitor, monFace);
    scene.add(pcGroup);

    // ── Shelves & Dynamic Products Container ─────────────────────────────────
    const shelfUnitGroups = new Map<string, { group: THREE.Group; expansionLevel: number; x: number; z: number; rotY: number }>();
    const shelfProductsGroup = new THREE.Group();
    scene.add(shelfProductsGroup);

    const metalMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.7 }));
    const woodMat = track(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.62 }));
    const fridgeFrameMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.32, metalness: 0.25 }));
    const fridgeGlowMat = track(new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));

    const savedLayout = g.save.shelfLayout ?? {};
    for (const u of SHELF_UNITS) {
      const custom = savedLayout[u.unitId];
      const ux = custom && Number.isFinite(custom.x) ? custom.x : u.x;
      const uz = custom && Number.isFinite(custom.z) ? custom.z : u.z;
      const urot = custom && Number.isFinite(custom.rotY) ? custom.rotY : u.rotY;
      const grp = new THREE.Group();
      grp.position.set(ux, 0, uz);
      grp.rotation.y = urot;

      if (u.kind === 'bakery') {
        const base = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.52, 0.95)), woodMat);
        base.position.y = 0.26;
        base.castShadow = true;
        base.receiveShadow = true;
        const back = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 1.85, 0.12)), woodMat);
        back.position.set(0, 0.92, -0.42);
        const plank0 = new THREE.Mesh(track(new THREE.BoxGeometry(2.54, 0.07, 0.85)), woodMat);
        plank0.position.set(0, 0.86, 0.02);
        const plank1 = new THREE.Mesh(track(new THREE.BoxGeometry(2.54, 0.07, 0.72)), woodMat);
        plank1.position.set(0, 1.38, -0.04);
        grp.add(base, back, plank0, plank1);
      } else if (u.kind === 'fridge') {
        const shell = new THREE.Mesh(track(new THREE.BoxGeometry(2.55, 2.35, 0.9)), fridgeFrameMat);
        shell.position.set(0, 1.175, -0.08);
        shell.castShadow = true;
        const inside = new THREE.Mesh(track(new THREE.BoxGeometry(2.34, 1.9, 0.06)), fridgeGlowMat);
        inside.position.set(0, 1.25, -0.4);
        grp.add(shell, inside);
        for (const by of [0.62, 1.18, 1.72]) {
          const sh = new THREE.Mesh(track(new THREE.BoxGeometry(2.34, 0.05, 0.74)), metalMat);
          sh.position.set(0, by, 0.02);
          grp.add(sh);
        }
      } else {
        const back = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 2.15, 0.1)), metalMat);
        back.position.set(0, 1.075, -0.2);
        back.castShadow = true;
        const legL = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 2.15, 0.75)), metalMat);
        legL.position.set(-1.26, 1.075, 0.08);
        const legR = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 2.15, 0.75)), metalMat);
        legR.position.set(1.26, 1.075, 0.08);
        grp.add(back, legL, legR);
        for (const by of [0.58, 1.16, 1.72]) {
          const sh = new THREE.Mesh(track(new THREE.BoxGeometry(2.48, 0.06, 0.72)), woodMat);
          sh.position.set(0, by, 0.08);
          sh.castShadow = true;
          sh.receiveShadow = true;
          grp.add(sh);
        }
      }
      scene.add(grp);
      shelfUnitGroups.set(u.unitId, { group: grp, expansionLevel: u.expansionLevel, x: ux, z: uz, rotY: urot });
    }

    // Glowing footprint frame shown under any shelf being moved (emerald = valid, rose = blocked!)
    const moveGhostMat = track(new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.45 }));
    const moveGhostRing = new THREE.Mesh(track(new THREE.BoxGeometry(2.75, 0.08, 1.1)), moveGhostMat);
    moveGhostRing.visible = false;
    scene.add(moveGhostRing);

    // Dynamic delivery boxes container
    const boxMeshes = new Map<number, THREE.Mesh>();
    const boxesGroup = new THREE.Group();
    scene.add(boxesGroup);
    const boxGeo = track(new THREE.BoxGeometry(0.66, 0.48, 0.56));

    // Player hands holding a cardboard box (reuses single material — zero leaks!)
    const heldBoxGroup = new THREE.Group();
    const heldBoxMat = track(new THREE.MeshStandardMaterial({ map: cardboardTexMap.bread, roughness: 0.75 }));
    const heldBoxMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.34, 0.38)), heldBoxMat);
    heldBoxMesh.position.set(0.32, -0.34, -0.68);
    heldBoxMesh.rotation.set(0.12, -0.22, 0);
    heldBoxGroup.add(heldBoxMesh);
    heldBoxGroup.visible = false;
    camera.add(heldBoxGroup);
    scene.add(camera);

    // NPC Staff meshes (Cashier & Restocker)
    const cashierNpc = buildPersonMesh(0x059669, 0x0f172a, 0xe0ac69, true);
    cashierNpc.group.position.set(4.25, 0, 3.2);
    cashierNpc.group.rotation.y = -Math.PI / 2;
    cashierNpc.group.visible = false;
    scene.add(cashierNpc.group);

    const restockerNpc = buildPersonMesh(0x0284c7, 0x1e293b, 0xf1c27d, true);
    restockerNpc.group.position.set(-1.5, 0, 4.3);
    restockerNpc.group.visible = false;
    scene.add(restockerNpc.group);

    // Per-shelf local product group so items MOVE & ROTATE WITH the shelf in real time!
    const shelfUnitProducts = new Map<string, THREE.Group>();
    const shelfBounceTimers = new Map<string, number>();
    shelfUnitGroups.forEach((info, unitId) => {
      const pg = new THREE.Group();
      info.group.add(pg);
      shelfUnitProducts.set(unitId, pg);
    });

    // Flying 3D item arcs + expanding glow rings when stocking shelves!
    const fxGroup = new THREE.Group();
    scene.add(fxGroup);
    const ringFxGeo = track(new THREE.RingGeometry(0.12, 0.24, 24));
    ringFxGeo.rotateX(-Math.PI / 2);
    const flyingItems: Array<{
      mesh: THREE.Mesh;
      start: THREE.Vector3;
      end: THREE.Vector3;
      age: number;
      dur: number;
    }> = [];
    const burstRings: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      age: number;
      dur: number;
    }> = [];
    let boxPickupTimer = 0;
    let boxTossTimer = 0;
    let walkBobPhase = 0;
    let targetFov = 68;
    const _handWorld = new THREE.Vector3();
    const _shelfWorld = new THREE.Vector3();

    const spawnStockEffect = (productId: ProductId, unitId: string, bayIndex: number, countToLaunch: number) => {
      const info = shelfUnitGroups.get(unitId);
      if (!info) return;
      const bayY = bayIndex === 0 ? 0.85 : bayIndex === 1 ? 1.32 : 1.82;
      _handWorld.set(0.32, -0.25, -0.65).applyMatrix4(camera.matrixWorld);
      const launches = Math.min(4, Math.max(1, countToLaunch));
      for (let i = 0; i < launches; i++) {
        const mesh = new THREE.Mesh(productGeoMap[productId], productMatMap[productId]);
        const end = new THREE.Vector3(
          info.x + (Math.random() - 0.5) * 1.1,
          bayY + (Math.random() - 0.5) * 0.1,
          info.z + (Math.random() - 0.5) * 0.35
        );
        mesh.position.copy(_handWorld);
        fxGroup.add(mesh);
        flyingItems.push({
          mesh,
          start: _handWorld.clone(),
          end,
          age: -i * 0.06,
          dur: 0.34,
        });
      }
      _shelfWorld.set(info.x, bayY, info.z);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringFxGeo, ringMat);
      ring.position.copy(_shelfWorld);
      fxGroup.add(ring);
      burstRings.push({ mesh: ring, mat: ringMat, age: 0, dur: 0.42 });
      shelfBounceTimers.set(unitId, 0.28);
      boxTossTimer = 0.22;
    };

    // Helper: rebuild product items inside each shelf unit's LOCAL group
    const rebuildShelfProducts = () => {
      while (shelfProductsGroup.children.length > 0) {
        shelfProductsGroup.remove(shelfProductsGroup.children[0]);
      }
      shelfUnitProducts.forEach((pg) => {
        while (pg.children.length > 0) pg.remove(pg.children[0]);
      });
      for (const s of g.shelves) {
        if (s.expansionLevel > g.save.storeExpansion || !s.productId || s.count <= 0) continue;
        const unitId = s.id.replace(/_b\d+$/, '');
        const pg = shelfUnitProducts.get(unitId);
        if (!pg) continue;
        const p = PRODUCT_BY_ID[s.productId];
        const bayY =
          s.kind === 'bakery'
            ? s.bayIndex === 0
              ? 0.9
              : 1.42
            : s.bayIndex === 0
              ? 0.62
              : s.bayIndex === 1
                ? 1.2
                : 1.76;
        const cols = 4;
        const spacingX = 0.52;
        for (let i = 0; i < s.count; i++) {
          const row = Math.floor(i / cols);
          const col = i % cols;
          const lx = -0.78 + col * spacingX;
          const lz = s.kind === 'gondola' ? 0.22 - row * 0.24 : 0.14 - row * 0.22;
          const mesh = new THREE.Mesh(productGeoMap[p.id], productMatMap[p.id]);
          mesh.position.set(lx, bayY + p.size[1] / 2, lz);
          mesh.castShadow = true;
          pg.add(mesh);
        }
      }
      g.dirtyShelves = false;
      syncStockCounts();
    };

    const rebuildDeliveryBoxes = () => {
      while (boxesGroup.children.length > 0) {
        boxesGroup.remove(boxesGroup.children[0]);
      }
      boxMeshes.clear();
      for (const b of g.boxes) {
        const mat = new THREE.MeshStandardMaterial({ map: cardboardTexMap[b.productId], roughness: 0.78 });
        const mesh = new THREE.Mesh(boxGeo, mat);
        mesh.position.set(b.x, 0.24, b.z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        boxesGroup.add(mesh);
        boxMeshes.set(b.id, mesh);
      }
      g.dirtyBoxes = false;
      setBoxCount(g.boxes.length);
    };

    const applyExpansionVisibility = () => {
      shelfUnitGroups.forEach((info) => {
        info.group.visible = info.expansionLevel <= g.save.storeExpansion;
      });
      g.dirtyExpansion = false;
    };

    // Helper: spawn AI customer outside
    const spawnCustomer = () => {
      const shirt = SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)];
      const pants = PANTS_COLORS[Math.floor(Math.random() * PANTS_COLORS.length)];
      const skin = SKIN_COLORS[Math.floor(Math.random() * SKIN_COLORS.length)];
      const pm = buildPersonMesh(shirt, pants, skin, false);
      const startX = -1.6 + Math.random() * 3.2;
      pm.group.position.set(startX, 0, 11.4);
      scene.add(pm.group);
      const names = langRef.current === 'ar' ? CUSTOMER_NAMES_AR : CUSTOMER_NAMES_EN;
      const cust: CustomerRuntime = {
        id: g.nextCustId++,
        name: names[Math.floor(Math.random() * names.length)],
        ...pm,
        pos: pm.group.position,
        yaw: Math.PI,
        state: 'ENTERING',
        target: new THREE.Vector3(0, 0, 3.8),
        targetShelfId: null,
        waitTimer: 0,
        basket: [],
        walkPhase: Math.random() * 6,
        wantsLeft: 1 + Math.floor(Math.random() * (g.save.storeExpansion >= 3 ? 4 : 3)),
        queueSlot: 0,
      };
      g.customers.push(cust);
    };

    // Interaction helpers
    const findNearestTarget = (): {
      kind: 'box' | 'shelf' | 'register' | 'pc' | 'door';
      box?: DeliveryBoxState;
      shelf?: ShelfSlotState;
      dist: number;
    } | null => {
      let best: { kind: 'box' | 'shelf' | 'register' | 'pc' | 'door'; box?: DeliveryBoxState; shelf?: ShelfSlotState; dist: number } | null = null;
      const check = (d: number, maxD: number, item: Omit<NonNullable<typeof best>, 'dist'>) => {
        if (d <= maxD && (!best || d < best.dist)) {
          best = { ...item, dist: d };
        }
      };

      // Boxes on floor (only if hands empty)
      if (!g.carried) {
        for (const b of g.boxes) {
          check(Math.hypot(playerPos.x - b.x, playerPos.z - b.z), 2.3, { kind: 'box', box: b });
        }
      } else {
        // Shelves matching carried item or empty
        for (const s of g.shelves) {
          if (s.expansionLevel > g.save.storeExpansion) continue;
          const compatible = s.productId === null || s.productId === g.carried.productId;
          if (!compatible || s.count >= s.maxCount) continue;
          const unit = shelfUnitGroups.get(s.id.replace(/_b\d+$/, ''));
          if (!unit) continue;
          const d = Math.hypot(playerPos.x - unit.x, playerPos.z - unit.z);
          check(d, 2.55, { kind: 'shelf', shelf: s });
        }
      }

      // Checkout register
      const queued = g.customers.filter((c) => c.state === 'QUEUED');
      if (queued.length > 0) {
        check(Math.hypot(playerPos.x - 3.2, playerPos.z - 3.2), 2.9, { kind: 'register' });
      }
      // Office PC
      check(Math.hypot(playerPos.x - 6.4, playerPos.z - 4.15), 2.4, { kind: 'pc' });
      // Open/Closed sign
      check(Math.hypot(playerPos.x + 2.35, playerPos.z - 5.4), 2.2, { kind: 'door' });
      return best;
    };

    const findNearestShelfUnit = (): { unitId: string; dist: number } | null => {
      let best: { unitId: string; dist: number } | null = null;
      shelfUnitGroups.forEach((info, unitId) => {
        if (info.expansionLevel > g.save.storeExpansion) return;
        const d = Math.hypot(playerPos.x - info.x, playerPos.z - info.z);
        if (d <= 3.1 && (!best || d < best.dist)) {
          best = { unitId, dist: d };
        }
      });
      return best;
    };

    let checkShelfValid: (uid: string, x: number, z: number, rotY: number) => boolean = () => true;
    let movingShelfOrigin: { x: number; z: number; rotY: number } | null = null;

    const doInteract = (stockAll = false) => {
      if (tabletRef.current || checkoutRef.current || summaryRef.current) return;

      // Move / Rearrange Shelves Mode!
      if (moveModeRef.current) {
        if (movingShelfRef.current) {
          const uid = movingShelfRef.current;
          const info = shelfUnitGroups.get(uid);
          if (info) {
            if (!checkShelfValid(uid, info.x, info.z, info.rotY)) {
              if (soundRef.current) smSound.error();
              showToast(
                langRef.current === 'ar'
                  ? 'لا يمكن وضع الرف هنا — ابتعد عن الجدران أو الرفوف الأخرى أو المدخل'
                  : 'Cannot place shelf here — clear walls, doorway, and other shelves'
              );
              return;
            }
            if (!g.save.shelfLayout) g.save.shelfLayout = {};
            g.save.shelfLayout[uid] = { x: info.x, z: info.z, rotY: info.rotY };
            g.dirtyShelves = true;
            persistNow();
            if (soundRef.current) smSound.thud();
            showToast(langRef.current === 'ar' ? 'تم تثبيت الرف في مكانه الجديد!' : 'Shelf placed & saved!');
          }
          movingShelfOrigin = null;
          movingShelfRef.current = null;
          setMovingShelfId(null);
          moveGhostRing.visible = false;
        } else {
          const found = findNearestShelfUnit();
          if (found) {
            const foundInfo = shelfUnitGroups.get(found.unitId);
            movingShelfOrigin = foundInfo
              ? { x: foundInfo.x, z: foundInfo.z, rotY: foundInfo.rotY }
              : null;
            movingShelfRef.current = found.unitId;
            setMovingShelfId(found.unitId);
            if (soundRef.current) smSound.pop();
          }
        }
        return;
      }

      const t = findNearestTarget();
      if (!t) return;

      if (t.kind === 'box' && t.box) {
        g.carried = { productId: t.box.productId, qty: t.box.qty };
        g.boxes = g.boxes.filter((b) => b.id !== t.box!.id);
        g.dirtyBoxes = true;
        heldBoxMat.map = cardboardTexMap[g.carried.productId];
        heldBoxMat.needsUpdate = true;
        heldBoxGroup.visible = true;
        boxPickupTimer = 0.28;
        setCarriedInfo({ ...g.carried });
        if (soundRef.current) smSound.thud();
        persistNow();
        return;
      }

      if (t.kind === 'shelf' && t.shelf && g.carried) {
        const s = t.shelf;
        const space = s.maxCount - s.count;
        const moveQty = stockAll ? Math.min(space, g.carried.qty) : 1;
        if (moveQty <= 0) return;
        const stockedProductId = g.carried.productId;
        const unitId = s.id.replace(/_b\d+$/, '');
        s.productId = stockedProductId;
        s.count += moveQty;
        g.carried.qty -= moveQty;
        g.dirtyShelves = true;
        spawnStockEffect(stockedProductId, unitId, s.bayIndex, moveQty);
        if (soundRef.current) smSound.pop();
        if (g.carried.qty <= 0) {
          g.carried = null;
          heldBoxGroup.visible = false;
          setCarriedInfo(null);
          showToast(isAr ? 'تم ترتيب الصندوق بالكامل!' : 'Box completely stocked!');
        } else {
          setCarriedInfo({ ...g.carried });
        }
        persistNow();
        return;
      }

      if (t.kind === 'register') {
        openCheckoutSession();
        return;
      }

      if (t.kind === 'pc') {
        document.exitPointerLock?.();
        setTabletOpen(true);
        return;
      }

      if (t.kind === 'door') {
        g.storeOpen = !g.storeOpen;
        g.dirtySign = true;
        setStoreOpen(g.storeOpen);
        if (soundRef.current) smSound.chime();
      }
    };

    const dropCarriedBox = () => {
      if (!g.carried) return;
      const fx = playerPos.x - Math.sin(yaw) * 1.1;
      const fz = playerPos.z - Math.cos(yaw) * 1.1;
      g.boxes.push({
        id: g.nextBoxId++,
        productId: g.carried.productId,
        qty: g.carried.qty,
        x: Math.max(-6.4, Math.min(6.8, fx)),
        z: Math.max(-5.2, Math.min(8.8, fz)),
      });
      g.carried = null;
      heldBoxGroup.visible = false;
      g.dirtyBoxes = true;
      setCarriedInfo(null);
      if (soundRef.current) smSound.thud();
      persistNow();
    };

    const openCheckoutSession = () => {
      const cust = g.customers.find((c) => c.state === 'QUEUED');
      if (!cust || cust.basket.length === 0) return;
      const total = Math.round(cust.basket.reduce((s, it) => s + it.price, 0) * 100) / 100;
      const isCard = Math.random() < 0.45;
      const bills = [5, 10, 20, 50, 100];
      const tendered = isCard
        ? total
        : bills.find((b) => b >= total) ?? Math.ceil(total / 10) * 10 + 10;
      document.exitPointerLock?.();
      setCheckout({
        customerId: cust.id,
        customerName: cust.name,
        items: cust.basket.map((it) => ({ ...it, scanned: false })),
        paymentType: isCard ? 'card' : 'cash',
        tendered,
        changeGiven: 0,
        total,
        allScanned: false,
      });
    };

    const slapNearestCustomer = () => {
      let best: CustomerRuntime | null = null;
      let bestDist = 4.5;
      for (const c of g.customers) {
        if (c.slapped) continue;
        const d = Math.hypot(c.pos.x - playerPos.x, c.pos.z - playerPos.z);
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      if (!best) {
        showToast(isAr ? 'اقترب من زبون لتعطيه كف!' : 'Walk closer to a customer to slap!');
        return;
      }
      best.slapped = true;
      best.slapLife = 0;
      const dx = best.pos.x - playerPos.x;
      const dz = best.pos.z - playerPos.z;
      const d = Math.max(0.1, Math.hypot(dx, dz));
      best.slapVel = new THREE.Vector3((dx / d) * 18, 22, (dz / d) * 18);
      best.slapSpin = new THREE.Vector3(11, 16, 9);
      best.state = 'LEAVING';
      // Close checkout if we just slapped the person currently checking out!
      if (checkoutRef.current && checkoutRef.current.customerId === best.id) {
        setCheckout(null);
      }
      // Re-index remaining queue straight back behind each other
      g.customers
        .filter((o) => !o.slapped && (o.state === 'QUEUED' || o.state === 'TO_CHECKOUT'))
        .sort((a, b) => a.queueSlot - b.queueSlot)
        .forEach((o, idx) => {
          o.queueSlot = idx;
          o.target.set(Math.max(-6.2, 1.75 - idx * 1.15), 0, 3.2);
        });
      if (soundRef.current) smSound.slap();
      showToast(
        isAr
          ? `👋 طاااخ! طار ${best.name} وما عاد بيرجع!`
          : `👋 SLAP! ${best.name} flew away forever!`
      );
    };

    g.actionFn = {
      interact: () => doInteract(false),
      fastStock: () => doInteract(true),
      dropBox: dropCarriedBox,
      openCheckout: openCheckoutSession,
      slapCustomer: slapNearestCustomer,
      toggleOpen: () => {
        g.storeOpen = !g.storeOpen;
        g.dirtySign = true;
        setStoreOpen(g.storeOpen);
        if (soundRef.current) smSound.chime();
      },
      toggleMoveMode: () => {
        if (moveModeRef.current && movingShelfRef.current) {
          const uid = movingShelfRef.current;
          const info = shelfUnitGroups.get(uid);
          if (info) {
            if (!checkShelfValid(uid, info.x, info.z, info.rotY) && movingShelfOrigin) {
              info.x = movingShelfOrigin.x;
              info.z = movingShelfOrigin.z;
              info.rotY = movingShelfOrigin.rotY;
              info.group.position.set(info.x, 0, info.z);
              info.group.rotation.y = info.rotY;
            }
            if (!g.save.shelfLayout) g.save.shelfLayout = {};
            g.save.shelfLayout[uid] = { x: info.x, z: info.z, rotY: info.rotY };
            g.dirtyShelves = true;
            persistNow();
          }
          movingShelfOrigin = null;
          movingShelfRef.current = null;
          setMovingShelfId(null);
          moveGhostRing.visible = false;
        }
        setMoveMode((m) => {
          const next = !m;
          if (next) {
            showToast(
              langRef.current === 'ar'
                ? 'وضع نقل الرفوف: اضغط E على أي رف لحمله، R للتدوير، E للتثبيت'
                : 'Move Mode: E to pick up shelf, R to rotate, E to place'
            );
          }
          return next;
        });
      },
      rotateShelf: () => {
        if (!movingShelfRef.current) return;
        const info = shelfUnitGroups.get(movingShelfRef.current);
        if (!info) return;
        info.rotY = (info.rotY + Math.PI / 2) % (Math.PI * 2);
        info.group.rotation.y = info.rotY;
        moveGhostRing.rotation.y = info.rotY;
        if (soundRef.current) smSound.pop();
      },
      syncSave: persistNow,
      refreshStock: syncStockCounts,
    };

    // ── Bullet-proof Input & Focus Recovery (fixes stuck movement on minimize/alt-tab!) ──
    const keys = new Set<string>();
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    const clearInputs = () => {
      keys.clear();
      isDragging = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && startedRef.current && !tabletRef.current) {
        e.preventDefault();
      }
      keys.add(e.code);
      if (!startedRef.current || tabletRef.current || checkoutRef.current || summaryRef.current) return;
      if (e.code === 'KeyE') doInteract(false);
      if (e.code === 'KeyF') doInteract(true);
      if (e.code === 'KeyG') dropCarriedBox();
      if (e.code === 'KeyK') slapNearestCustomer();
      if (e.code === 'KeyO') g.actionFn.toggleOpen?.();
      if (e.code === 'KeyM') g.actionFn.toggleMoveMode?.();
      if (e.code === 'KeyR') g.actionFn.rotateShelf?.();
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onPointerLockChange = () => {
      if (document.pointerLockElement !== renderer.domElement) {
        isDragging = false;
      }
    };
    const onVisibilityChange = () => {
      if (document.hidden) clearInputs();
    };

    const onMouseDown = (e: MouseEvent) => {
      if (!startedRef.current || tabletRef.current || checkoutRef.current || summaryRef.current) return;
      if (e.button === 0) {
        isDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        if (document.pointerLockElement !== renderer.domElement) {
          try {
            renderer.domElement.requestPointerLock?.();
          } catch {
            // iframe fallback uses drag-look smoothly
          }
        }
      }
    };
    const onMouseUp = () => { isDragging = false; };
    const onMouseMove = (e: MouseEvent) => {
      if (!startedRef.current || tabletRef.current || checkoutRef.current || summaryRef.current) return;
      if (document.pointerLockElement === renderer.domElement) {
        yaw -= e.movementX * 0.0024;
        pitch = Math.max(-0.95, Math.min(0.85, pitch - e.movementY * 0.0022));
      } else if (isDragging) {
        yaw -= (e.clientX - lastX) * 0.004;
        pitch = Math.max(-0.95, Math.min(0.85, pitch - (e.clientY - lastY) * 0.0036));
        lastX = e.clientX;
        lastY = e.clientY;
      }
    };
    const onResize = () => {
      clearInputs();
      const nw = mount.clientWidth || window.innerWidth;
      const nh = mount.clientHeight || window.innerHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('resize', onResize);

    // Pre-build initial visuals
    applyExpansionVisibility();
    rebuildShelfProducts();
    rebuildDeliveryBoxes();

    // ── Exact Solid AABB Hitbox Solver (Wall Slabs + Rotated Shelves + Counter + PC + Cars + Shops!) ──
    const overlapsBox = (px: number, pz: number, r: number, cx: number, cz: number, hw: number, hd: number) =>
      px + r > cx - hw && px - r < cx + hw && pz + r > cz - hd && pz - r < cz + hd;

    const getShelfHalfExtents = (rotY: number): [number, number] => {
      const sideways = Math.abs(Math.sin(rotY)) > 0.5;
      return sideways ? [0.46, 1.32] : [1.32, 0.46];
    };

    const isShelfPlacementValid = (uid: string, x: number, z: number, rotY: number) => {
      const [hw, hd] = getShelfHalfExtents(rotY);
      // Keep clear of store walls
      if (x - hw < -7.0 || x + hw > 7.5 || z - hd < -5.7 || z + hd > 4.2) return false;
      // Keep clear of front doorway corridor
      if (overlapsBox(x, z, 0, 0, 4.4, hw + 1.5, hd + 1.0)) return false;
      // Keep clear of checkout counter
      if (overlapsBox(x, z, 0.2, 3.2, 3.2, hw + 0.72, hd + 1.35)) return false;
      // Keep clear of PC desk
      if (overlapsBox(x, z, 0.2, 6.4, 4.15, hw + 0.9, hd + 0.55)) return false;
      // Keep clear of other visible shelves
      let hitOther = false;
      shelfUnitGroups.forEach((other, otherId) => {
        if (hitOther || otherId === uid || other.expansionLevel > g.save.storeExpansion) return;
        const [ohw, ohd] = getShelfHalfExtents(other.rotY);
        if (overlapsBox(x, z, 0.08, other.x, other.z, hw + ohw, hd + ohd)) hitOther = true;
      });
      return !hitOther;
    };
    checkShelfValid = isShelfPlacementValid;

    const isBlockedAt = (px: number, pz: number): boolean => {
      const r = 0.34;
      // Outer neighborhood bounds
      if (px < -30 || px > 30 || pz < -18 || pz > 35) return true;
      // Exact supermarket solid wall slabs (generous open doorway x ∈ [-1.52, 1.52] at z = 5.55!)
      if (overlapsBox(px, pz, r, 0.3, -6.05, 7.85, 0.19)) return true; // back wall
      if (overlapsBox(px, pz, r, -7.35, -0.25, 0.19, 5.95)) return true; // left wall
      if (overlapsBox(px, pz, r, 7.95, -0.25, 0.19, 5.95)) return true; // right wall
      if (overlapsBox(px, pz, r, -4.5, 5.55, 2.95, 0.20)) return true; // front-left glass wall
      if (overlapsBox(px, pz, r, 4.75, 5.55, 3.20, 0.20)) return true; // front-right glass wall
      // Checkout counter & PC desk
      if (overlapsBox(px, pz, r, 3.2, 3.2, 0.65, 1.28)) return true;
      if (overlapsBox(px, pz, r, 6.4, 4.15, 0.82, 0.45)) return true;
      // All visible shelf units (skip the one currently being carried!)
      let shelfHit = false;
      shelfUnitGroups.forEach((info, uid) => {
        if (shelfHit || info.expansionLevel > g.save.storeExpansion || uid === movingShelfRef.current) return;
        const [hw, hd] = getShelfHalfExtents(info.rotY);
        if (overlapsBox(px, pz, r, info.x, info.z, hw, hd)) shelfHit = true;
      });
      if (shelfHit) return true;
      // Parked cars in east parking lot
      for (const cz of [-2.2, 1.0, 4.2]) {
        if (overlapsBox(px, pz, r, 19.5, cz, 2.05, 0.98)) return true;
      }
      // Park fountain across the crosswalk
      if (Math.hypot(px, pz - 28) < 2.65 + r) return true;
      // Neighboring shops across boulevard
      for (const bx of [-23, -12.5, 13.5, 24.5]) {
        if (overlapsBox(px, pz, r, bx, 27.5, 4.45, 3.45)) return true;
      }
      return false;
    };

    let rafId = 0;
    let lastTime = performance.now();
    let uiTimer = 0;
    let elapsed = 0;
    let doorSlide = 0;
    const skyBgColor = new THREE.Color(0xfdba74);
    const skyRiseColor = new THREE.Color(0xfdba74);
    const skyDayColor = new THREE.Color(0x87ceeb);
    const skySetColor = new THREE.Color(0xfb923c);
    const skyDuskColor = new THREE.Color(0x1e293b);
    scene.background = skyBgColor;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      if (g.dirtyExpansion) applyExpansionVisibility();
      if (g.dirtyShelves) rebuildShelfProducts();
      if (g.dirtyBoxes) rebuildDeliveryBoxes();
      if (g.dirtySign) {
        openSignMat.map = g.storeOpen ? openTexTrue : openTexFalse;
        openSignMat.needsUpdate = true;
        g.dirtySign = false;
      }
      if (g.dirtyStaff) {
        cashierNpc.group.visible = g.save.hasCashier;
        restockerNpc.group.visible = g.save.hasRestocker;
        g.dirtyStaff = false;
      }

      // First-person movement with separate X/Z axis sliding + smooth Sprint & head-bob!
      let movingNow = false;
      let sprintingNow = false;
      if (startedRef.current && !tabletRef.current && !checkoutRef.current && !summaryRef.current) {
        const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
        const strafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
        if (fwd !== 0 || strafe !== 0) {
          movingNow = true;
          sprintingNow = keys.has('ShiftLeft') || keys.has('ShiftRight');
          const speed = sprintingNow ? 8.6 : 4.9;
          const sin = Math.sin(yaw);
          const cos = Math.cos(yaw);
          const stepX = (-sin * fwd + cos * strafe) * speed * dt;
          const stepZ = (-cos * fwd - sin * strafe) * speed * dt;
          if (!isBlockedAt(playerPos.x + stepX, playerPos.z)) {
            playerPos.x += stepX;
          }
          if (!isBlockedAt(playerPos.x, playerPos.z + stepZ)) {
            playerPos.z += stepZ;
          }
          walkBobPhase += dt * (sprintingNow ? 14.5 : 9.2);
        }
      }
      targetFov = sprintingNow ? 75.5 : 68;
      if (Math.abs(camera.fov - targetFov) > 0.08) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8.5);
        camera.updateProjectionMatrix();
      }
      const bobY = movingNow ? Math.sin(walkBobPhase) * (sprintingNow ? 0.055 : 0.028) : 0;

      // Held box animations: smooth pickup lift, stocking toss recoil & walking sway
      if (boxPickupTimer > 0) boxPickupTimer = Math.max(0, boxPickupTimer - dt);
      if (boxTossTimer > 0) boxTossTimer = Math.max(0, boxTossTimer - dt);
      const liftOffset = boxPickupTimer > 0 ? -((boxPickupTimer / 0.28) ** 2) * 0.42 : 0;
      const tossPulse = boxTossTimer > 0 ? Math.sin((boxTossTimer / 0.22) * Math.PI) : 0;
      heldBoxMesh.position.set(
        0.32 + (movingNow ? Math.cos(walkBobPhase * 0.5) * 0.012 : 0),
        -0.34 + liftOffset + tossPulse * 0.09 + (movingNow ? Math.sin(walkBobPhase) * (sprintingNow ? 0.028 : 0.015) : 0),
        -0.68 - tossPulse * 0.14
      );
      heldBoxMesh.rotation.set(0.12 - tossPulse * 0.42, -0.22, tossPulse * 0.08);

      // Update flying 3D item arcs into shelves
      for (let i = flyingItems.length - 1; i >= 0; i--) {
        const fi = flyingItems[i];
        fi.age += dt;
        if (fi.age < 0) {
          fi.mesh.visible = false;
          continue;
        }
        fi.mesh.visible = true;
        const t = Math.min(1, fi.age / fi.dur);
        const ease = 1 - (1 - t) * (1 - t);
        fi.mesh.position.lerpVectors(fi.start, fi.end, ease);
        fi.mesh.position.y += Math.sin(t * Math.PI) * 0.72;
        fi.mesh.rotation.y += dt * 11;
        fi.mesh.rotation.x += dt * 5;
        const sc = 1 + Math.sin(t * Math.PI) * 0.22;
        fi.mesh.scale.setScalar(sc);
        if (t >= 1) {
          fxGroup.remove(fi.mesh);
          flyingItems.splice(i, 1);
        }
      }

      // Update expanding sparkle rings on stocked shelves
      for (let i = burstRings.length - 1; i >= 0; i--) {
        const br = burstRings[i];
        br.age += dt;
        const t = Math.min(1, br.age / br.dur);
        br.mesh.scale.setScalar(1 + t * 3.4);
        br.mat.opacity = (1 - t) * 0.9;
        if (t >= 1) {
          fxGroup.remove(br.mesh);
          br.mat.dispose();
          burstRings.splice(i, 1);
        }
      }

      // Gentle pop-bounce on shelf product groups when newly stocked
      shelfBounceTimers.forEach((rem, uid) => {
        const next = Math.max(0, rem - dt);
        const pg = shelfUnitProducts.get(uid);
        if (pg) {
          const p = next > 0 ? Math.sin((next / 0.28) * Math.PI) * 0.08 : 0;
          pg.scale.set(1 + p * 0.4, 1 + p * 1.4, 1 + p * 0.4);
        }
        if (next <= 0) shelfBounceTimers.delete(uid);
        else shelfBounceTimers.set(uid, next);
      });

      // Live preview when carrying/moving a shelf unit (products move WITH the shelf!)
      if (movingShelfRef.current) {
        const info = shelfUnitGroups.get(movingShelfRef.current);
        if (info) {
          const rawX = playerPos.x - Math.sin(yaw) * 2.6;
          const rawZ = playerPos.z - Math.cos(yaw) * 2.6;
          const snapX = Math.max(-5.8, Math.min(6.4, Math.round(rawX * 4) / 4));
          const snapZ = Math.max(-4.8, Math.min(2.6, Math.round(rawZ * 4) / 4));
          info.x = snapX;
          info.z = snapZ;
          info.group.position.set(snapX, 0, snapZ);
          info.group.rotation.y = info.rotY;
          moveGhostRing.position.set(snapX, 0.04, snapZ);
          moveGhostRing.rotation.y = info.rotY;
          const valid = isShelfPlacementValid(movingShelfRef.current, snapX, snapZ, info.rotY);
          moveGhostMat.color.setHex(valid ? 0x34d399 : 0xf43f5e);
          moveGhostRing.visible = true;
        }
      } else {
        moveGhostRing.visible = false;
      }

      // Animate traffic cars, fountain water jet, and drifting clouds
      for (const tc of trafficCars) {
        tc.group.position.x += tc.speed * dt;
        if (tc.speed > 0 && tc.group.position.x > tc.maxX) tc.group.position.x = tc.minX;
        if (tc.speed < 0 && tc.group.position.x < tc.minX) tc.group.position.x = tc.maxX;
      }
      fountainJet.position.y = 2.1 + Math.sin(elapsed * 5.2) * 0.14;
      fountainJet.scale.setScalar(0.9 + Math.sin(elapsed * 6.5) * 0.12);
      for (const cl of clouds) {
        cl.position.x += dt * 0.7;
        if (cl.position.x > 62) cl.position.x = -62;
      }

      camera.position.set(playerPos.x, playerPos.y + bobY, playerPos.z);
      camEuler.set(pitch, yaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(camEuler);

      // ── Sunrise (06:30) → Noon (12:30) → Sunset (19:30 Auto-Close!) ──
      if (startedRef.current && g.storeOpen && !summaryRef.current && !tabletRef.current) {
        g.clockMins += dt * 4.5; // ~2.9 min per full sunrise-to-sunset day
        if (g.clockMins >= 18 * 60 && !g.sunsetWarned) {
          g.sunsetWarned = true;
          showToast(
            langRef.current === 'ar'
              ? 'اقترب الغروب! سيغلق المحل تلقائياً الساعة 19:30'
              : 'Sunset approaching! Store closes automatically at 19:30'
          );
        }
        if (g.clockMins >= 19.5 * 60) {
          g.clockMins = 19.5 * 60;
          if (soundRef.current) smSound.chime();
          endDayNow();
        }
      }
      const dayT = Math.max(0, Math.min(1, (g.clockMins - 6.5 * 60) / (13 * 60)));
      const sunAngle = dayT * Math.PI;
      sun.position.set(Math.cos(sunAngle) * 28, Math.max(2.5, Math.sin(sunAngle) * 26), 18);
      let lampPower = 0;
      if (dayT < 0.18) {
        // Sunrise golden-pink glow
        const tRise = dayT / 0.18;
        skyBgColor.copy(skyRiseColor).lerp(skyDayColor, tRise);
        sun.color.setHex(0xffedd5);
        sun.intensity = 1.05 + tRise * 0.55;
        lampPower = (1 - tRise) * 8;
      } else if (dayT < 0.74) {
        // Crisp bright daylight
        skyBgColor.copy(skyDayColor);
        sun.color.setHex(0xfffbeb);
        sun.intensity = 1.6;
      } else {
        // Warm orange-indigo sunset
        const tSet = (dayT - 0.74) / 0.26;
        skyBgColor.copy(skySetColor).lerp(skyDuskColor, tSet);
        sun.color.setHex(0xf97316);
        sun.intensity = Math.max(0.32, 1.45 - tSet * 1.15);
        lampPower = tSet * 18;
      }
      for (const lp of streetLampLights) {
        lp.intensity = lampPower;
      }

      // Automatic glass door opens for player or shoppers
      let someoneAtDoor = Math.hypot(playerPos.x, playerPos.z - 5.55) < 2.5;
      if (!someoneAtDoor) {
        for (const c of g.customers) {
          if (Math.hypot(c.pos.x, c.pos.z - 5.55) < 2.5) {
            someoneAtDoor = true;
            break;
          }
        }
      }
      const targetSlide = someoneAtDoor ? 1.25 : 0;
      doorSlide += (targetSlide - doorSlide) * Math.min(1, dt * 6);
      doorLeft.position.x = -0.79 - doorSlide;
      doorRight.position.x = 0.79 + doorSlide;

      // Spawn AI customers slowly while open: 25s normal/high, 16s when prices are cheap!
      if (startedRef.current && g.storeOpen && !summaryRef.current) {
        const maxCust = 3 + g.save.storeExpansion;
        g.spawnTimer -= dt;
        if (g.spawnTimer <= 0 && g.customers.filter((c) => !c.slapped).length < maxCust) {
          const avgRatio =
            PRODUCTS.reduce((acc, p) => acc + g.save.prices[p.id] / p.marketPrice, 0) / PRODUCTS.length;
          g.spawnTimer = avgRatio <= 0.96 ? 16 : 25;
          spawnCustomer();
        }
      }

      // Update AI Customers
      for (let i = g.customers.length - 1; i >= 0; i--) {
        const c = g.customers[i];
        // Slapped customers fly spinning up into the sky and NEVER come back!
        if (c.slapped && c.slapVel && c.slapSpin) {
          c.slapLife = (c.slapLife ?? 0) + dt;
          c.slapVel.y += 12 * dt; // accelerate skyward!
          c.group.position.addScaledVector(c.slapVel, dt);
          c.group.rotation.x += c.slapSpin.x * dt;
          c.group.rotation.y += c.slapSpin.y * dt;
          c.group.rotation.z += c.slapSpin.z * dt;
          const sc = Math.max(0.02, 1 - c.slapLife * 0.34);
          c.group.scale.setScalar(sc);
          if (c.slapLife >= 2.8) {
            scene.remove(c.group);
            g.customers.splice(i, 1);
          }
          continue;
        }
        const dx = c.target.x - c.pos.x;
        const dz = c.target.z - c.pos.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.14 && c.state !== 'QUEUED') {
          const move = Math.min(dist, 2.25 * dt);
          c.pos.x += (dx / dist) * move;
          c.pos.z += (dz / dist) * move;
          c.yaw = Math.atan2(dx, dz);
          c.group.rotation.y = c.yaw;
          c.walkPhase += dt * 7.5;
          c.leftLeg.rotation.x = Math.sin(c.walkPhase) * 0.45;
          c.rightLeg.rotation.x = -Math.sin(c.walkPhase) * 0.45;
          c.leftArm.rotation.x = -Math.sin(c.walkPhase) * 0.3;
          c.rightArm.rotation.x = Math.sin(c.walkPhase) * 0.3;
        } else {
          c.leftLeg.rotation.x *= 0.8;
          c.rightLeg.rotation.x *= 0.8;
          c.leftArm.rotation.x *= 0.8;
          c.rightArm.rotation.x *= 0.8;

          if (c.state === 'ENTERING' || (c.state === 'BROWSING' && c.waitTimer <= 0)) {
            // If returning from a shelf visit, try to pick item!
            if (c.state === 'BROWSING' && c.targetShelfId) {
              const s = g.shelves.find((ss) => ss.id === c.targetShelfId);
              if (s && s.productId && s.count > 0) {
                const p = PRODUCT_BY_ID[s.productId];
                const price = g.save.prices[p.id];
                const mood = priceMood(price, p.marketPrice);
                if (mood === 'gouge') {
                  g.dayMissed += 1;
                } else if (mood === 'high' && Math.random() < 0.45) {
                  g.dayMissed += 1;
                } else {
                  s.count -= 1;
                  g.dirtyShelves = true;
                  c.basket.push({ id: Math.random(), productId: p.id, price, scanned: false });
                  c.bagMesh.visible = true;
                }
              } else {
                g.dayMissed += 1;
              }
              c.wantsLeft -= 1;
              c.targetShelfId = null;
            }

            // Pick next stocked shelf or go to checkout
            const stocked = g.shelves.filter(
              (s) => s.expansionLevel <= g.save.storeExpansion && s.productId && s.count > 0
            );
            if (c.wantsLeft > 0 && stocked.length > 0) {
              const pick = stocked[Math.floor(Math.random() * stocked.length)];
              const u = shelfUnitGroups.get(pick.id.replace(/_b\d+$/, ''));
              if (u) {
                c.state = 'BROWSING';
                c.targetShelfId = pick.id;
                c.target.set(u.x + (Math.random() - 0.5) * 0.9, 0, u.z + 1.05);
                c.waitTimer = 1.4;
              } else {
                c.wantsLeft = 0;
              }
            } else if (c.basket.length > 0) {
              const queueIdx = g.customers.filter((o) => !o.slapped && (o.state === 'QUEUED' || o.state === 'TO_CHECKOUT')).length;
              c.queueSlot = queueIdx;
              c.state = 'TO_CHECKOUT';
              // Straight back-to-back line behind each other along -X axis (NOT sideways!)
              c.target.set(Math.max(-6.2, 1.75 - queueIdx * 1.15), 0, 3.2);
            } else {
              c.state = 'LEAVING';
              c.target.set(0, 0, 12);
            }
          } else if (c.state === 'BROWSING') {
            c.waitTimer -= dt;
          } else if (c.state === 'TO_CHECKOUT') {
            c.state = 'QUEUED';
            c.group.rotation.y = Math.PI / 2;
          } else if (c.state === 'LEAVING') {
            scene.remove(c.group);
            g.customers.splice(i, 1);
          }
        }
      }

      // Hired Cashier NPC auto-checks out queued customers
      if (g.save.hasCashier && !checkoutRef.current && startedRef.current) {
        const front = g.customers.find((c) => c.state === 'QUEUED');
        if (front) {
          g.cashierTimer += dt;
          if (g.cashierTimer >= 3.2) {
            g.cashierTimer = 0;
            const total = Math.round(front.basket.reduce((s, it) => s + it.price, 0) * 100) / 100;
            front.state = 'LEAVING';
            front.target.set(0, 0, 12);
            front.bagMesh.visible = true;
            front.basket = [];
            g.customers
              .filter((c) => !c.slapped && (c.state === 'QUEUED' || c.state === 'TO_CHECKOUT'))
              .sort((a, b) => a.queueSlot - b.queueSlot)
              .forEach((c, idx) => {
                c.queueSlot = idx;
                c.target.set(Math.max(-6.2, 1.75 - idx * 1.15), 0, 3.2);
              });
            grantCash(total, true);
            g.save.totalCustomers += 1;
            g.dayServed += 1;
            grantXp(10);
            if (soundRef.current) smSound.cash();
          }
        }
      }

      // Hired Restocker NPC auto-moves boxes onto matching/empty shelves
      if (g.save.hasRestocker && startedRef.current && g.boxes.length > 0) {
        g.restockerTimer += dt;
        restockerNpc.group.position.x = -1.6 + Math.sin(elapsed * 1.4) * 1.8;
        restockerNpc.group.position.z = 2.4 + Math.cos(elapsed * 1.1) * 1.4;
        if (g.restockerTimer >= 4.2) {
          g.restockerTimer = 0;
          const b = g.boxes[0];
          const shelf =
            g.shelves.find(
              (s) => s.expansionLevel <= g.save.storeExpansion && s.productId === b.productId && s.count < s.maxCount
            ) ??
            g.shelves.find(
              (s) => s.expansionLevel <= g.save.storeExpansion && s.productId === null
            );
          if (shelf) {
            const moved = Math.min(shelf.maxCount - shelf.count, b.qty);
            shelf.productId = b.productId;
            shelf.count += moved;
            b.qty -= moved;
            if (b.qty <= 0) g.boxes.shift();
            g.dirtyShelves = true;
            g.dirtyBoxes = true;
            persistNow();
          }
        }
      }

      // Update UI prompt & clock ~6 times/sec
      uiTimer += dt;
      if (uiTimer >= 0.16) {
        uiTimer = 0;
        setClockText(fmtTime(g.clockMins));
        setDayProgressPct(Math.round(dayT * 100));
        const activeShelves = g.shelves.filter((s) => s.expansionLevel <= g.save.storeExpansion);
        const stockedRatio = activeShelves.length
          ? activeShelves.filter((s) => s.count > 0).length / activeShelves.length
          : 1;
        const unlockedProds = PRODUCTS.filter((p) => g.save.unlockedLicenses.includes(p.licenseTier));
        const avgPriceRatio = unlockedProds.length
          ? unlockedProds.reduce((sum, p) => sum + (g.save.prices[p.id] ?? p.marketPrice) / p.marketPrice, 0) / unlockedProds.length
          : 1;
        const priceScore = avgPriceRatio <= 1.05 ? 1.4 : avgPriceRatio <= 1.25 ? 0.6 : -0.6;
        const missPenalty = Math.min(1.5, g.dayMissed * 0.25);
        const nextRating = Math.round(Math.max(1.0, Math.min(5.0, 2.2 + stockedRatio * 1.6 + priceScore - missPenalty)) * 10) / 10;
        setStoreRating(nextRating);
        setIsSprinting(sprintingNow);
        setQueueCount(g.customers.filter((c) => c.state === 'QUEUED').length);
        if (startedRef.current && !tabletRef.current && !checkoutRef.current && !summaryRef.current) {
          if (moveModeRef.current) {
            if (movingShelfRef.current) {
              setPrompt({
                key: 'E / R',
                text: isAr ? 'تثبيت الرف في مكانه · R للتدوير 90°' : 'Place shelf · R to rotate 90°',
                action: 'shelf_place',
              });
            } else {
              const sf = findNearestShelfUnit();
              setPrompt(
                sf
                  ? {
                      key: 'E',
                      text: isAr ? 'احمل هذا الرف وانقله' : 'Pick up & move this shelf',
                      action: 'shelf_move',
                    }
                  : null
              );
            }
          } else {
            const hit = findNearestTarget();
            if (!hit) {
              setPrompt(null);
          } else if (hit.kind === 'box' && hit.box) {
            const p = PRODUCT_BY_ID[hit.box.productId];
            setPrompt({
              key: 'E',
              text: isAr
                ? `احمل صندوق ${p.nameAr} (×${hit.box.qty})`
                : `Pick up ${p.nameEn} box (×${hit.box.qty})`,
              action: 'box',
              productId: hit.box.productId,
            });
          } else if (hit.kind === 'shelf' && g.carried) {
            const p = PRODUCT_BY_ID[g.carried.productId];
            setPrompt({
              key: 'E / F',
              text: isAr
                ? `رتّب ${p.nameAr} على الرف (F لتعبئة الكل)`
                : `Stock ${p.nameEn} (F to stock all)`,
              action: 'shelf',
              productId: g.carried.productId,
            });
          } else if (hit.kind === 'register') {
            setPrompt({
              key: 'E',
              text: isAr ? 'افتح الكاشير وحاسب الزبون' : 'Open Register & Checkout',
              action: 'register',
            });
          } else if (hit.kind === 'pc') {
            setPrompt({
              key: 'E',
              text: isAr ? 'افتح كمبيوتر إدارة المحل (MarketOS)' : 'Open MarketOS Computer',
              action: 'pc',
            });
            } else if (hit.kind === 'door') {
              setPrompt({
                key: 'E',
                text: g.storeOpen
                  ? isAr ? 'إغلاق المحل (CLOSED)' : 'Close Store'
                  : isAr ? 'فتح المحل (OPEN)' : 'Open Store',
                action: 'door',
              });
            }
          }
        } else {
          setPrompt(null);
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.exitPointerLock?.();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      disposables.forEach((d) => d.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const xpNeeded = xpForLevel(level);
  const xpPct = Math.min(100, Math.round((xp / xpNeeded) * 100));
  const changeNeeded = checkout ? Math.max(0, Math.round((checkout.tendered - checkout.total) * 100) / 100) : 0;
  const changeExact = checkout ? Math.abs(checkout.changeGiven - changeNeeded) < 0.015 : false;

  return (
    <div className="relative h-screen w-full overflow-hidden bg-sky-900 select-none">
      {/* Live 3D Supermarket Canvas */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Center Reticle */}
      {started && !tabletOpen && !checkout && !daySummary && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-1/2 top-1/2 z-10 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-amber-400/70 shadow"
        />
      )}

      {/* Top HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-start justify-between gap-2 p-3 sm:p-4">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              document.exitPointerLock?.();
              onExit();
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-slate-950/90 px-3 text-xs font-bold text-white hover:bg-slate-900 cursor-pointer"
          >
            <BackArrow className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'الرئيسية' : 'Home'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label="Sound"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-slate-950/90 text-white hover:bg-slate-900 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          {/* Cash */}
          <div className="flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-slate-950/90 px-3 py-2 text-sm font-black text-emerald-400 font-mono tabular-nums">
            <DollarSign className="h-4 w-4" aria-hidden="true" />
            <span>{cash.toFixed(2)}</span>
          </div>

          {/* Store Level & XP */}
          <div className="flex items-center gap-2 rounded-lg border border-amber-400/40 bg-slate-950/90 px-3 py-1.5 text-xs text-white">
            <Store className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span className="font-bold">Lv.{level}</span>
            <div className="h-1.5 w-14 overflow-hidden rounded-full bg-white/15">
              <div className="h-full bg-amber-400 transition-all" style={{ width: `${xpPct}%` }} />
            </div>
          </div>

          {/* Day, Sunrise→Sunset progress & Rating */}
          <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-slate-950/90 px-3 py-1.5 text-xs font-bold text-white font-mono tabular-nums">
            {dayProgressPct < 20 ? (
              <Sunrise className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            ) : dayProgressPct > 72 ? (
              <Sunset className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-yellow-300" aria-hidden="true" />
            )}
            <div className="flex flex-col gap-0.5">
              <span>{isAr ? `اليوم ${day}` : `Day ${day}`} · {clockText}</span>
              <div className="h-1 w-20 overflow-hidden rounded-full bg-white/15">
                <div
                  className={`h-full transition-all ${dayProgressPct > 75 ? 'bg-orange-400' : 'bg-amber-300'}`}
                  style={{ width: `${dayProgressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Store Rating */}
          <div className="hidden items-center gap-1 rounded-lg border border-amber-400/35 bg-slate-950/90 px-2.5 py-2 text-xs font-black text-amber-300 font-mono sm:flex">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
            <span>{storeRating.toFixed(1)}</span>
          </div>
        </div>

        {/* Right Controls: OPEN/CLOSED + MarketOS Tablet + End Day */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => gameRef.current.actionFn.toggleOpen?.()}
            className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-black cursor-pointer ${
              storeOpen
                ? 'border-emerald-400/60 bg-emerald-600 text-white hover:bg-emerald-500'
                : 'border-rose-400/60 bg-rose-600 text-white hover:bg-rose-500'
            }`}
          >
            <DoorOpen className="h-4 w-4" aria-hidden="true" />
            <span>{storeOpen ? (isAr ? 'مفتوح' : 'OPEN') : isAr ? 'مغلق' : 'CLOSED'}</span>
          </button>

          <button
            type="button"
            onClick={() => gameRef.current.actionFn.toggleMoveMode?.()}
            className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-black cursor-pointer ${
              moveMode
                ? 'border-amber-300 bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'border-white/20 bg-slate-950/90 text-amber-300 hover:bg-slate-900'
            }`}
          >
            <Move className="h-4 w-4" aria-hidden="true" />
            <span>{moveMode ? (isAr ? 'إنهاء النقل' : 'Done Moving') : isAr ? 'نقل الرفوف' : 'Move Shelves'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              document.exitPointerLock?.();
              setCheckout(null);
              setTabletOpen((o) => !o);
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-sky-400/60 bg-sky-600 px-3.5 text-xs font-black text-white hover:bg-sky-500 cursor-pointer"
          >
            <Laptop className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'كمبيوتر المحل' : 'MarketOS'}</span>
            {boxCount > 0 && (
              <span className="rounded bg-amber-400 px-1.5 text-[10px] font-black text-slate-950">
                {boxCount}
              </span>
            )}
          </button>

          {queueCount > 0 && (
            <button
              type="button"
              onClick={() => gameRef.current.actionFn.openCheckout?.()}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-500 px-3.5 text-xs font-black text-slate-950 hover:bg-amber-400 cursor-pointer animate-pulse"
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? `الكاشير (${queueCount})` : `Checkout (${queueCount})`}</span>
            </button>
          )}

          <button
            type="button"
            onClick={endDayNow}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-slate-950/90 px-3 text-xs font-bold text-slate-200 hover:bg-slate-900 cursor-pointer"
          >
            <span>{isAr ? 'إنهاء اليوم' : 'End Day'}</span>
          </button>
        </div>
      </div>

      {/* Carried Box HUD badge with real product icon */}
      {carriedInfo && started && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-20 -translate-x-1/2 rounded-xl border border-amber-400/60 bg-slate-950/92 px-4 py-2 text-xs font-bold text-amber-200 shadow-lg flex items-center gap-2.5">
          <ProductIcon productId={carriedInfo.productId} className="h-6 w-6 shrink-0" />
          <span>
            {isAr
              ? `تحمل: ${PRODUCT_BY_ID[carriedInfo.productId].nameAr} (×${carriedInfo.qty}) · G للإفلات`
              : `Carrying: ${PRODUCT_BY_ID[carriedInfo.productId].nameEn} (×${carriedInfo.qty}) · G to drop`}
          </span>
        </div>
      )}

      {/* Center Interact Prompt with real product icon */}
      {prompt && started && !tabletOpen && !checkout && !daySummary && (
        <div className="pointer-events-auto fixed left-1/2 top-[58%] z-20 -translate-x-1/2">
          <button
            type="button"
            onClick={() => gameRef.current.actionFn.interact?.()}
            className="flex items-center gap-2 rounded-xl border border-amber-400/70 bg-slate-950/92 px-4 py-2 text-xs font-bold text-white shadow-xl hover:bg-slate-900 cursor-pointer"
          >
            <span className="rounded bg-amber-400 px-2 py-0.5 font-mono text-[11px] font-black text-slate-950">
              {prompt.key}
            </span>
            {prompt.productId && <ProductIcon productId={prompt.productId} className="h-5 w-5 shrink-0" />}
            <span>{prompt.text}</span>
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-xl border border-emerald-400/50 bg-slate-950/95 px-5 py-2.5 text-xs font-bold text-emerald-200 shadow-2xl">
          {toast}
        </div>
      )}

      {/* Bottom Controls Strip */}
      {started && !tabletOpen && !checkout && !daySummary && (
        <div className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex items-center justify-center gap-2 px-4">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-950/88 px-3.5 py-2 text-[11px] font-semibold text-slate-200">
            <span>WASD {isAr ? 'حركة' : 'Move'}</span>
            <span className="text-slate-600">·</span>
            <span className={isSprinting ? 'font-black text-amber-300' : ''}>
              Shift {isAr ? 'جري' : 'Sprint'}
            </span>
            <span className="text-slate-600">·</span>
            <span>E {isAr ? 'تفاعل' : 'Interact'}</span>
            <span className="text-slate-600">·</span>
            <span>M {isAr ? 'نقل الرفوف' : 'Move Shelves'}</span>
            <span className="text-slate-600">·</span>
            <span>F {isAr ? 'تعبئة كاملة' : 'Fill Shelf'}</span>
            <span className="text-slate-600">·</span>
            <span>TAB {isAr ? 'المتجر والطلب' : 'MarketOS'}</span>
            <span className="text-slate-600">·</span>
            <span>O {isAr ? 'فتح/إغلاق' : 'Open/Close'}</span>
            <span className="text-slate-600">·</span>
            <button
              type="button"
              onClick={() => gameRef.current.actionFn.slapCustomer?.()}
              className="rounded bg-rose-500/25 px-2 py-0.5 font-bold text-rose-200 hover:bg-rose-500/40 cursor-pointer"
            >
              👋 {isAr ? 'كف! (K)' : 'Slap! (K)'}
            </button>
            {movingShelfId && (
              <>
                <span className="text-slate-600">·</span>
                <button
                  type="button"
                  onClick={() => gameRef.current.actionFn.rotateShelf?.()}
                  className="inline-flex items-center gap-1 rounded bg-amber-500/25 px-2 py-0.5 text-amber-200 hover:bg-amber-500/40 cursor-pointer"
                >
                  <RotateCw className="h-3 w-3" aria-hidden="true" />
                  <span>{isAr ? 'تدوير 90° (R)' : 'Rotate 90° (R)'}</span>
                </button>
              </>
            )}
            {carriedInfo && (
              <>
                <span className="text-slate-600">·</span>
                <button
                  type="button"
                  onClick={() => gameRef.current.actionFn.dropBox?.()}
                  className="rounded bg-rose-500/20 px-2 py-0.5 text-rose-300 hover:bg-rose-500/35 cursor-pointer"
                >
                  G {isAr ? 'إسقاط الصندوق' : 'Drop Box'}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Welcome Entry Overlay */}
      {!started && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/72 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-amber-400/50 bg-slate-900 p-7 text-center text-white shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-600 text-amber-300 shadow-lg">
              <Store className="h-9 w-9" aria-hidden="true" />
            </div>
            <h1 className="font-display mt-4 text-3xl font-black text-amber-300">
              {isAr ? 'محاكي السوبر ماركت 3D' : 'Supermarket Simulator 3D'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {isAr
                ? 'أدر متجرك الخاص بالكامل: اشترِ البضاعة من الكمبيوتر، احمل الصناديق من الخارج، رتّب الخبز والحليب والبضائع على الرفوف، حدد الأسعار، حاسب الزبائن عند الكاشير، ووسّع محلك!'
                : 'Run your own 3D supermarket: order stock boxes, carry & stock bread, milk and groceries on shelves, set prices, scan items at checkout, hire staff, and expand your store!'}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-950/80 p-3 text-xs">
              <div>
                <p className="font-mono text-base font-black text-emerald-400">{fmt(cash)}</p>
                <p className="text-slate-400">{isAr ? 'رأس المال' : 'Cash'}</p>
              </div>
              <div>
                <p className="font-mono text-base font-black text-amber-400">Lv.{level}</p>
                <p className="text-slate-400">{isAr ? 'مستوى المحل' : 'Store Level'}</p>
              </div>
              <div>
                <p className="font-mono text-base font-black text-sky-400">{isAr ? `اليوم ${day}` : `Day ${day}`}</p>
                <p className="text-slate-400">{isAr ? 'حفظ تلقائي' : 'Auto-Saved'}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setStarted(true);
                if (soundEnabled) smSound.chime();
              }}
              className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-8 py-3 text-base font-black text-white shadow-lg transition hover:bg-emerald-500 active:scale-[0.99] cursor-pointer"
            >
              <Play className="h-5 w-5" aria-hidden="true" />
              <span>{isAr ? 'افتح السوبر ماركت وابدأ اللعب' : 'Enter Supermarket & Play'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Interactive Checkout Register Modal */}
      {checkout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-emerald-400/50 bg-slate-900 text-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 bg-emerald-950/70 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-lg font-black">
                    {isAr ? `الكاشير — ${checkout.customerName}` : `Checkout — ${checkout.customerName}`}
                  </h2>
                  <p className="text-[11px] text-emerald-200/80">
                    {checkout.allScanned
                      ? checkout.paymentType === 'card'
                        ? isAr ? 'الدفع بالبطاقة جاهز!' : 'Card payment ready!'
                        : isAr ? 'احسب الباقي وأعطه للزبون' : 'Give exact cash change'
                      : isAr ? 'اضغط على كل منتج (أو Space) للمسح بالباركود' : 'Click each item (or press Space) to scan'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckout(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Items conveyor list */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {checkout.items.map((it) => {
                  const p = PRODUCT_BY_ID[it.productId];
                  return (
                    <button
                      key={it.id}
                      type="button"
                      disabled={it.scanned}
                      onClick={() => scanItem(it.id)}
                      className={`flex flex-col items-center rounded-xl border p-3 text-center transition ${
                        it.scanned
                          ? 'border-emerald-400/50 bg-emerald-950/40 text-emerald-300'
                          : 'border-amber-400/50 bg-slate-800 hover:border-amber-300 hover:bg-slate-750 cursor-pointer'
                      }`}
                    >
                      <div className="relative mb-1.5 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900/90 border border-white/10">
                        <ProductIcon productId={it.productId} className={`h-8 w-8 ${it.scanned ? 'opacity-50' : ''}`} />
                        {it.scanned && (
                          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-slate-950 shadow">
                            <Check className="h-3 w-3 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-bold">{isAr ? p.nameAr : p.nameEn}</span>
                      <span className="font-mono text-xs text-amber-300">{fmt(it.price)}</span>
                    </button>
                  );
                })}
              </div>

              {/* Register Total Display */}
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-950 px-4 py-3 font-mono">
                <span className="text-xs text-slate-400">{isAr ? 'الإجمالي' : 'TOTAL'}</span>
                <span className="text-2xl font-black text-emerald-400">{fmt(checkout.total)}</span>
              </div>

              {/* Payment Section */}
              {!checkout.allScanned ? (
                <button
                  type="button"
                  onClick={scanNextItem}
                  className="w-full rounded-xl bg-amber-500 py-3 text-sm font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  {isAr ? 'مسح المنتج التالي (Space)' : 'Scan Next Item (Space)'}
                </button>
              ) : checkout.paymentType === 'card' ? (
                <button
                  type="button"
                  onClick={() => finishCheckoutSale(checkout)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-black text-white hover:bg-emerald-500 cursor-pointer"
                >
                  <CreditCard className="h-5 w-5" aria-hidden="true" />
                  <span>{isAr ? `تأكيد الدفع بالبطاقة ${fmt(checkout.total)}` : `Approve Card ${fmt(checkout.total)}`}</span>
                </button>
              ) : (
                <div className="space-y-3 rounded-xl border border-white/10 bg-slate-950/80 p-4">
                  <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                    <div>
                      <p className="text-slate-400">{isAr ? 'استلمت' : 'Received'}</p>
                      <p className="text-base font-black text-white">{fmt(checkout.tendered)}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">{isAr ? 'الباقي المطلوب' : 'Change Due'}</p>
                      <p className="text-base font-black text-amber-400">{fmt(changeNeeded)}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">{isAr ? 'الباقي المعطى' : 'Given'}</p>
                      <p className={`text-base font-black ${changeExact ? 'text-emerald-400' : 'text-sky-400'}`}>
                        {fmt(checkout.changeGiven)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {[10, 5, 1, 0.5, 0.25].map((bill) => (
                      <button
                        key={bill}
                        type="button"
                        onClick={() => addChange(bill)}
                        className="rounded-lg border border-emerald-400/40 bg-emerald-950/70 px-3 py-1.5 font-mono text-xs font-bold text-emerald-200 hover:bg-emerald-800 cursor-pointer"
                      >
                        +${bill < 1 ? bill.toFixed(2) : bill}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setCheckout((p) => (p ? { ...p, changeGiven: 0 } : null))}
                      className="rounded-lg border border-rose-400/40 bg-rose-950/60 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-900 cursor-pointer"
                    >
                      {isAr ? 'تصفير' : 'Clear'}
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setCheckout((p) => (p ? { ...p, changeGiven: changeNeeded } : null))}
                      className="flex-1 rounded-xl border border-amber-400/50 bg-amber-500/20 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                    >
                      {isAr ? 'الباقي الصحيح' : 'Exact Change'}
                    </button>
                    <button
                      type="button"
                      disabled={!changeExact}
                      onClick={() => finishCheckoutSale(checkout)}
                      className={`flex-1 rounded-xl py-2.5 text-sm font-black transition ${
                        changeExact
                          ? 'bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {isAr ? 'إتمام البيع' : 'Complete Sale'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MarketOS Management Tablet */}
      {tabletOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/78 p-3 sm:p-6">
          <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-sky-400/40 bg-slate-900 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 bg-slate-950 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <Laptop className="h-5 w-5 text-sky-400" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-lg font-black text-white">
                    MarketOS <span className="text-sky-400">· {isAr ? 'إدارة السوبر ماركت' : 'Store Manager'}</span>
                  </h2>
                  <p className="font-mono text-xs text-emerald-400">{fmt(cash)} · Lv.{level} · {isAr ? `توسعة ${storeExpansion}/4` : `Expansion ${storeExpansion}/4`}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTabletOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-1.5 border-b border-white/10 bg-slate-950/70 px-4 py-2 overflow-x-auto">
              {[
                { id: 'order', icon: Package, labelAr: 'شراء البضاعة', labelEn: 'Order Stock' },
                { id: 'prices', icon: Tag, labelAr: 'التسعير', labelEn: 'Pricing' },
                { id: 'upgrade', icon: TrendingUp, labelAr: 'التوسعة والرخص', labelEn: 'Expand & Licenses' },
                { id: 'staff', icon: Users, labelAr: 'الموظفين', labelEn: 'Staff' },
              ].map((t) => {
                const Icon = t.icon;
                const active = tabletTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTabletTab(t.id as typeof tabletTab)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer ${
                      active ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-white/8'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isAr ? t.labelAr : t.labelEn}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {/* TAB: ORDER STOCK */}
              {tabletTab === 'order' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {PRODUCTS.map((p) => {
                    const unlocked = unlockedLicenses.includes(p.licenseTier);
                    const unitCost = p.boxCost / p.boxQty;
                    const inStore = stockSnapshot[p.id] ?? 0;
                    return (
                      <div
                        key={p.id}
                        className={`flex flex-col rounded-xl border p-3.5 ${
                          unlocked ? 'border-white/10 bg-slate-950/75' : 'border-white/5 bg-slate-950/40 opacity-65'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-slate-900">
                              <ProductIcon productId={p.id} className={`h-9 w-9 ${unlocked ? '' : 'opacity-40 grayscale'}`} />
                              {!unlocked && (
                                <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 border border-white/20">
                                  <Lock className="h-3 w-3 text-slate-300" />
                                </span>
                              )}
                            </div>
                            <div>
                              <p className="text-sm font-bold">{isAr ? p.nameAr : p.nameEn}</p>
                              <p className="font-mono text-[11px] text-slate-400">
                                {isAr ? `الرف: ${inStore} · ×${p.boxQty}/صندوق` : `Shelf: ${inStore} · ×${p.boxQty}/box`}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between text-xs font-mono text-slate-300">
                          <span>{isAr ? `للحبة: ${fmt(unitCost)}` : `Unit: ${fmt(unitCost)}`}</span>
                          <span className="text-amber-300">{isAr ? `السوق: ${fmt(p.marketPrice)}` : `Mkt: ${fmt(p.marketPrice)}`}</span>
                        </div>
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => orderProduct(p.id)}
                          className={`mt-3 w-full rounded-lg py-2 text-xs font-black transition ${
                            unlocked
                              ? 'bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {unlocked
                            ? isAr ? `اطلب صندوق (${fmt(p.boxCost)})` : `Order Box (${fmt(p.boxCost)})`
                            : isAr ? `تحتاج رخصة ${p.licenseTier}` : `Requires License ${p.licenseTier}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB: PRICING */}
              {tabletTab === 'prices' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {PRODUCTS.filter((p) => unlockedLicenses.includes(p.licenseTier)).map((p) => {
                    const pr = prices[p.id];
                    const mood = priceMood(pr, p.marketPrice);
                    const cost = p.boxCost / p.boxQty;
                    const profit = pr - cost;
                    return (
                      <div key={p.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-950/75 p-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-slate-900">
                            <ProductIcon productId={p.id} className="h-8 w-8" />
                          </div>
                          <div>
                            <p className="text-sm font-bold">{isAr ? p.nameAr : p.nameEn}</p>
                            <p className="font-mono text-[11px] text-slate-400">
                              {isAr ? `السوق ${fmt(p.marketPrice)} · الربح ${fmt(profit)}` : `Mkt ${fmt(p.marketPrice)} · Profit ${fmt(profit)}`}
                            </p>
                          <span
                            className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              mood === 'great'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : mood === 'fair'
                                  ? 'bg-sky-500/20 text-sky-300'
                                  : mood === 'high'
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {mood === 'great'
                              ? isAr ? 'ممتاز — زبائن أكثر' : 'Great Deal'
                              : mood === 'fair'
                                ? isAr ? 'سعر عادل' : 'Fair Price'
                                : mood === 'high'
                                  ? isAr ? 'مرتفع قليلاً' : 'A Bit High'
                                  : isAr ? 'غالي جداً!' : 'Too Expensive!'}
                          </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 font-mono">
                          <button
                            type="button"
                            onClick={() => adjustPrice(p.id, -0.25)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-14 text-center text-sm font-black text-amber-300">{fmt(pr)}</span>
                          <button
                            type="button"
                            onClick={() => adjustPrice(p.id, 0.25)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB: EXPANSIONS & LICENSES */}
              {tabletTab === 'upgrade' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-display mb-2.5 text-sm font-black text-amber-300">
                      {isAr ? 'توسعة مساحة السوبر ماركت والرفوف' : 'Store Expansions & New Shelves'}
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {EXPANSIONS.map((exp) => {
                        const owned = storeExpansion >= exp.level;
                        return (
                          <div key={exp.level} className={`flex flex-col rounded-xl border p-4 ${owned ? 'border-emerald-400/50 bg-emerald-950/30' : 'border-white/10 bg-slate-950/75'}`}>
                            <Sparkles className="h-5 w-5 text-amber-400" aria-hidden="true" />
                            <p className="mt-2 text-sm font-bold">{isAr ? exp.nameAr : exp.nameEn}</p>
                            <p className="mt-1 text-xs text-slate-400">{isAr ? exp.descAr : exp.descEn}</p>
                            <button
                              type="button"
                              disabled={owned}
                              onClick={() => buyExpansion(exp.level)}
                              className={`mt-auto pt-3 w-full rounded-lg py-2 text-xs font-black ${
                                owned
                                  ? 'bg-emerald-700/40 text-emerald-300 cursor-default'
                                  : 'bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                              }`}
                            >
                              {owned
                                ? isAr ? 'مفعّلة ✓' : 'Owned ✓'
                                : isAr ? `شراء (${fmt(exp.cost)} · Lv.${exp.requiredLevel})` : `Buy (${fmt(exp.cost)} · Lv.${exp.requiredLevel})`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-display mb-2.5 text-sm font-black text-sky-300">
                      {isAr ? 'رخص المنتجات الجديدة' : 'Product Licenses'}
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {LICENSES.map((lic) => {
                        const owned = unlockedLicenses.includes(lic.tier);
                        return (
                          <div key={lic.tier} className={`flex flex-col rounded-xl border p-4 ${owned ? 'border-emerald-400/50 bg-emerald-950/30' : 'border-white/10 bg-slate-950/75'}`}>
                            <Award className="h-5 w-5 text-sky-400" aria-hidden="true" />
                            <p className="mt-2 text-sm font-bold">{isAr ? lic.nameAr : lic.nameEn}</p>
                            <p className="mt-1 text-xs text-slate-400">
                              {lic.products.map((id) => (isAr ? PRODUCT_BY_ID[id].nameAr : PRODUCT_BY_ID[id].nameEn)).join(' · ')}
                            </p>
                            <button
                              type="button"
                              disabled={owned}
                              onClick={() => buyLicense(lic.tier)}
                              className={`mt-auto pt-3 w-full rounded-lg py-2 text-xs font-black ${
                                owned
                                  ? 'bg-emerald-700/40 text-emerald-300 cursor-default'
                                  : 'bg-sky-600 text-white hover:bg-sky-500 cursor-pointer'
                              }`}
                            >
                              {owned
                                ? isAr ? 'مرخّصة ✓' : 'Unlocked ✓'
                                : isAr ? `شراء (${fmt(lic.cost)} · Lv.${lic.requiredLevel})` : `Buy (${fmt(lic.cost)} · Lv.${lic.requiredLevel})`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: STAFF */}
              {tabletTab === 'staff' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className={`rounded-xl border p-5 ${hasCashier ? 'border-emerald-400/50 bg-emerald-950/30' : 'border-white/10 bg-slate-950/75'}`}>
                    <UserCheck className="h-7 w-7 text-emerald-400" aria-hidden="true" />
                    <h3 className="mt-2 text-base font-black">{isAr ? 'كاشير تلقائي' : 'Cashier NPC'}</h3>
                    <p className="mt-1 text-xs text-slate-300">
                      {isAr
                        ? 'يقف خلف الكاشير ويحاسب الزبائن تلقائياً طوال اليوم بينما تركز أنت على الترتيب والتوسعة!'
                        : 'Stands behind the register and automatically checks out waiting customers.'}
                    </p>
                    <button
                      type="button"
                      disabled={hasCashier}
                      onClick={() => hireStaff('cashier')}
                      className={`mt-4 w-full rounded-lg py-2.5 text-xs font-black ${
                        hasCashier
                          ? 'bg-emerald-700/40 text-emerald-300 cursor-default'
                          : 'bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer'
                      }`}
                    >
                      {hasCashier ? (isAr ? 'يعمل الآن ✓' : 'Active ✓') : isAr ? `توظيف (${fmt(CASHIER_COST)})` : `Hire (${fmt(CASHIER_COST)})`}
                    </button>
                  </div>

                  <div className={`rounded-xl border p-5 ${hasRestocker ? 'border-emerald-400/50 bg-emerald-950/30' : 'border-white/10 bg-slate-950/75'}`}>
                    <Package className="h-7 w-7 text-sky-400" aria-hidden="true" />
                    <h3 className="mt-2 text-base font-black">{isAr ? 'عامل ترتيب الرفوف' : 'Restocker NPC'}</h3>
                    <p className="mt-1 text-xs text-slate-300">
                      {isAr
                        ? 'ينقل البضائع من صناديق التوصيل أمام الباب مباشرةً إلى الرفوف الفارغة أو المطابقة تلقائياً.'
                        : 'Automatically stocks products from outdoor delivery boxes onto matching shelves.'}
                    </p>
                    <button
                      type="button"
                      disabled={hasRestocker}
                      onClick={() => hireStaff('restocker')}
                      className={`mt-4 w-full rounded-lg py-2.5 text-xs font-black ${
                        hasRestocker
                          ? 'bg-emerald-700/40 text-emerald-300 cursor-default'
                          : 'bg-sky-600 text-white hover:bg-sky-500 cursor-pointer'
                      }`}
                    >
                      {hasRestocker ? (isAr ? 'يعمل الآن ✓' : 'Active ✓') : isAr ? `توظيف (${fmt(RESTOCKER_COST)})` : `Hire (${fmt(RESTOCKER_COST)})`}
                    </button>
                  </div>

                  <div className="sm:col-span-2 flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={resetProgress}
                      className="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-950/50 cursor-pointer"
                    >
                      {isAr ? 'إعادة تشغيل المحل من اليوم الأول' : 'Reset Store to Day 1'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* End-of-Day Profit Summary Modal */}
      {daySummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4">
          <div className="w-full max-w-md rounded-2xl border border-amber-400/50 bg-slate-900 p-6 text-center text-white shadow-2xl">
            <Award className="mx-auto h-11 w-11 text-amber-400" aria-hidden="true" />
            <h2 className="font-display mt-2 text-2xl font-black text-amber-300">
              {isAr ? `تقرير اليوم ${daySummary.day}` : `Day ${daySummary.day} Summary`}
            </h2>
            <div className="mt-4 space-y-2 rounded-xl bg-slate-950/85 p-4 text-sm font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">{isAr ? 'المبيعات' : 'Revenue'}</span>
                <span className="font-bold text-emerald-400">+{fmt(daySummary.revenue)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">{isAr ? 'المشتريات والتوسعات' : 'Expenses'}</span>
                <span className="font-bold text-rose-400">-{fmt(daySummary.cost)}</span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2">
                <span className="text-white font-bold">{isAr ? 'صافي الربح' : 'Net Profit'}</span>
                <span className={`font-black ${daySummary.revenue - daySummary.cost >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {fmt(daySummary.revenue - daySummary.cost)}
                </span>
              </div>
              <div className="flex justify-between pt-1 text-xs">
                <span className="text-slate-400">{isAr ? 'الزبائن المخدومون' : 'Served'}</span>
                <span className="text-white">{daySummary.served}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">{isAr ? 'مبيعات ضائعة' : 'Missed'}</span>
                <span className="text-amber-300">{daySummary.missed}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={startNextDay}
              className="mt-5 w-full rounded-xl bg-emerald-600 py-3 text-sm font-black text-white hover:bg-emerald-500 cursor-pointer"
            >
              {isAr ? `ابدأ اليوم ${daySummary.day + 1}` : `Start Day ${daySummary.day + 1}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
