import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Coins,
  DoorOpen,
  Eraser,
  Eye,
  Hammer,
  Home,
  Layers,
  Lock,
  Minus,
  Moon,
  MousePointer2,
  Plus,
  RotateCcw,
  RotateCw,
  Shuffle,
  Sparkles,
  Sun,
  Sunset,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import {
  BUILDING_BY_TYPE,
  BUILDING_DEFS,
  type BuildingType,
  buildCitizenMesh,
  buildCityTileMesh,
  type BuiltCitizen,
  type CitizenMeta,
  type CityDayTime,
  type CitySave,
  citySound,
  createStarterCity,
  GRID_SIZE,
  gridToWorld,
  HOUSE_COLORS,
  type HouseColorId,
  loadCitySave,
  PRANK_DEFS,
  type PrankId,
  saveCityState,
  setCitizenBurstLabel,
  setCitizenNameLabel,
  TILE_SIZE,
  type TileData,
  tileKey,
} from './city/cityData';
import {
  buildHouseInterior,
  INTERIOR_DOOR,
  INTERIOR_FLOOR2_OFFSET,
  INTERIOR_HALF_D,
  INTERIOR_HALF_W,
  INTERIOR_ORIGIN_Y,
} from './city/houseInterior';
import type { Language } from '../types';

interface CityBuilderViewProps {
  lang: Language;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onExit: () => void;
}

type ToolMode = 'select' | 'build' | 'citizen' | 'erase';

interface CarEntity {
  group: THREE.Group;
  x: number;
  z: number;
  tx: number;
  tz: number;
  speed: number;
}

interface LightingPreset {
  sky: number;
  fog: number;
  hemiSky: number;
  hemiGround: number;
  hemiInt: number;
  sunColor: number;
  sunInt: number;
  sunPos: [number, number, number];
  waterColor: number;
}

const LIGHTING: Record<CityDayTime, LightingPreset> = {
  day: {
    sky: 0x87ceeb,
    fog: 0x9bd7f0,
    hemiSky: 0xdbeafe,
    hemiGround: 0x4d7c0f,
    hemiInt: 0.95,
    sunColor: 0xfff8e7,
    sunInt: 1.55,
    sunPos: [34, 46, 26],
    waterColor: 0x0ea5e9,
  },
  sunset: {
    sky: 0xfb923c,
    fog: 0xfdba74,
    hemiSky: 0xfed7aa,
    hemiGround: 0x7c2d12,
    hemiInt: 0.85,
    sunColor: 0xffa94d,
    sunInt: 1.45,
    sunPos: [-42, 18, 28],
    waterColor: 0x0369a1,
  },
  night: {
    sky: 0x0f172a,
    fog: 0x1e293b,
    hemiSky: 0x334155,
    hemiGround: 0x090d16,
    hemiInt: 0.55,
    sunColor: 0x93c5fd,
    sunInt: 0.62,
    sunPos: [-24, 38, -20],
    waterColor: 0x0c4a6e,
  },
};

const MAX_CITIZENS = 80;
const ISLAND_SPAN = GRID_SIZE * TILE_SIZE;
const HALF_SPAN = ISLAND_SPAN / 2;

const HOUSE_SWAP_TYPES: BuildingType[] = ['cottage', 'villa', 'townhouse', 'tower', 'shop'];

function buildMiniCarMesh(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.28, 1.24),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.25 })
  );
  body.position.y = 0.24;
  body.castShadow = true;

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.24, 0.66),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.1 })
  );
  cabin.position.set(0, 0.46, -0.06);
  cabin.castShadow = true;

  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  const wheelGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.1, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.34, 0.38],
    [0.34, 0.38],
    [-0.34, -0.38],
    [0.34, -0.38],
  ]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, 0.12, wz);
    g.add(w);
  }

  const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.05), headMat);
  hl.position.set(-0.2, 0.26, 0.63);
  const hr = hl.clone();
  hr.position.x = 0.2;

  g.add(body, cabin, hl, hr);
  return g;
}

function disposeObjectTree(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => {
        if (m) m.dispose();
      });
    } else if (mat) {
      mat.dispose();
    }
  });
}

function parseTileKey(key: string): [number, number] {
  const [x, z] = key.split(',').map(Number);
  return [x, z];
}

function pickRandomWalkTarget(tiles: Record<string, TileData>): [number, number] {
  const walkable: Array<[number, number]> = [];
  for (const [key, t] of Object.entries(tiles)) {
    if (t.type === 'road' || t.type === 'park' || t.type === 'fountain') {
      const [gx, gz] = parseTileKey(key);
      walkable.push(gridToWorld(gx, gz));
    }
  }
  if (walkable.length > 0) {
    const pick = walkable[Math.floor(Math.random() * walkable.length)];
    return [pick[0] + (Math.random() - 0.5) * 1.9, pick[1] + (Math.random() - 0.5) * 1.9];
  }
  const lim = HALF_SPAN - 1.5;
  return [(Math.random() * 2 - 1) * lim, (Math.random() * 2 - 1) * lim];
}

function getRoadCoords(tiles: Record<string, TileData>): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const [key, t] of Object.entries(tiles)) {
    if (t.type === 'road') {
      const [gx, gz] = parseTileKey(key);
      out.push(gridToWorld(gx, gz));
    }
  }
  return out;
}

export function CityBuilderView({
  lang,
  soundEnabled,
  onToggleSound,
  onExit,
}: CityBuilderViewProps) {
  const isAr = lang === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const initialSave = useMemo<CitySave>(() => loadCitySave(), []);

  const [tiles, setTiles] = useState<Record<string, TileData>>(initialSave.tiles);
  const [coins, setCoins] = useState<number>(initialSave.coins);
  const [citizenCount, setCitizenCount] = useState<number>(initialSave.citizenCount);
  const [citizensMeta, setCitizensMeta] = useState<CitizenMeta[]>(() => {
    const existing = initialSave.citizensMeta ?? [];
    const list: CitizenMeta[] = [];
    for (let i = 0; i < initialSave.citizenCount; i++) {
      list.push(
        existing[i] ?? {
          id: `cit-init-${i}`,
          name: '',
          inCage: false,
          punishCount: 0,
        }
      );
    }
    return list;
  });
  const [dayTime, setDayTime] = useState<CityDayTime>(initialSave.dayTime);

  const [tool, setTool] = useState<ToolMode>('select');
  const [activeBuildType, setActiveBuildType] = useState<BuildingType>('cottage');
  const [buildColor, setBuildColor] = useState<HouseColorId>('sky');
  const [buildRot, setBuildRot] = useState<number>(0);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [selectedCitizenId, setSelectedCitizenId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState<string>('');
  const [fpCitizenId, setFpCitizenId] = useState<string | null>(null);
  const [inHouse, setInHouse] = useState<boolean>(false);
  const [houseFloor, setHouseFloor] = useState<1 | 2>(1);
  const [nearHouse, setNearHouse] = useState<boolean>(false);
  const [nearCitizenName, setNearCitizenName] = useState<string | null>(null);
  const [orbitDragMode, setOrbitDragMode] = useState<boolean>(false);
  const [confirmAction, setConfirmAction] = useState<'starter' | 'clear' | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Refs synced with latest React state for Three.js loop & event listeners
  const tilesRef = useRef(tiles);
  const coinsRef = useRef(coins);
  const citizenCountRef = useRef(citizenCount);
  const citizensMetaRef = useRef(citizensMeta);
  const dayTimeRef = useRef(dayTime);
  const toolRef = useRef(tool);
  const activeBuildTypeRef = useRef(activeBuildType);
  const buildColorRef = useRef(buildColor);
  const buildRotRef = useRef(buildRot);
  const selectedKeyRef = useRef(selectedKey);
  const selectedCitizenIdRef = useRef(selectedCitizenId);
  const fpCitizenIdRef = useRef(fpCitizenId);
  const inHouseRef = useRef(inHouse);
  const houseFloorRef = useRef(houseFloor);
  const orbitDragModeRef = useRef(orbitDragMode);
  const soundEnabledRef = useRef(soundEnabled);

  tilesRef.current = tiles;
  coinsRef.current = coins;
  citizenCountRef.current = citizenCount;
  citizensMetaRef.current = citizensMeta;
  dayTimeRef.current = dayTime;
  toolRef.current = tool;
  activeBuildTypeRef.current = activeBuildType;
  buildColorRef.current = buildColor;
  buildRotRef.current = buildRot;
  selectedKeyRef.current = selectedKey;
  selectedCitizenIdRef.current = selectedCitizenId;
  fpCitizenIdRef.current = fpCitizenId;
  inHouseRef.current = inHouse;
  houseFloorRef.current = houseFloor;
  orbitDragModeRef.current = orbitDragMode;
  soundEnabledRef.current = soundEnabled;

  // Imperative Three.js bridge callbacks
  const sceneBridgeRef = useRef<{
    syncAllTiles: (nextTiles: Record<string, TileData>, nextDayTime: CityDayTime) => void;
    upsertTile: (key: string, data: TileData, pop?: boolean) => void;
    removeTile: (key: string) => void;
    spawnCitizen: (wx?: number, wz?: number, meta?: CitizenMeta) => void;
    syncCitizens: (metas: CitizenMeta[]) => void;
    renameCitizen: (id: string, name: string) => void;
    setCitizenCaged: (id: string, caged: boolean, cageWorld?: [number, number]) => void;
    triggerPrank: (id: string, prankId: PrankId, burstText: string, colorHex: string, duration: number) => void;
    slapCitizenToSun: (id: string, burstText: string) => void;
    enterFirstPerson: (id: string) => void;
    exitFirstPerson: () => void;
    enterNearestHouse: () => void;
    exitHouse: () => void;
    toggleHouseFloor: () => void;
    slapNearestInFp: () => void;
    applyDayTime: (dt: CityDayTime) => void;
    setSelectedRing: (key: string | null) => void;
    adjustZoom: (delta: number) => void;
    resetCamera: () => void;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Persist save state
  useEffect(() => {
    saveCityState({ tiles, citizenCount, citizensMeta, coins, dayTime });
  }, [tiles, citizenCount, citizensMeta, coins, dayTime]);

  // Derived city stats
  const cityStats = useMemo(() => {
    let popCap = 6;
    let buildingCount = 0;
    let incomePerTick = 4;
    for (const t of Object.values(tiles)) {
      const def = BUILDING_BY_TYPE[t.type];
      if (!def) continue;
      popCap += def.popCap * (def.isHouse ? t.floors : 1);
      incomePerTick += def.incomePerFloor * (def.isHouse ? t.floors : 1);
      if (t.type !== 'road') buildingCount += 1;
    }
    return { popCap, buildingCount, incomePerTick };
  }, [tiles]);

  // Passive city income tick every 4s
  useEffect(() => {
    const id = window.setInterval(() => {
      setCoins((c) => c + cityStats.incomePerTick);
    }, 4000);
    return () => window.clearInterval(id);
  }, [cityStats.incomePerTick]);

  // Update lighting and night windows when dayTime changes
  useEffect(() => {
    sceneBridgeRef.current?.applyDayTime(dayTime);
    sceneBridgeRef.current?.syncAllTiles(tilesRef.current, dayTime);
  }, [dayTime]);

  // Update selected tile ring
  useEffect(() => {
    sceneBridgeRef.current?.setSelectedRing(selectedKey);
  }, [selectedKey]);

  const addCitizens = useCallback(
    (amount: number, wx?: number, wz?: number) => {
      const curr = citizenCountRef.current;
      if (curr >= MAX_CITIZENS) {
        showToast(isAr ? 'وصلت المدينة للحد الأقصى للسكان (80)!' : 'Max population reached (80)!');
        return;
      }
      const add = Math.min(amount, MAX_CITIZENS - curr);
      const newMetas: CitizenMeta[] = [];
      for (let i = 0; i < add; i++) {
        const meta: CitizenMeta = {
          id: `cit-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          name: '',
          inCage: false,
          punishCount: 0,
        };
        newMetas.push(meta);
        const ox = wx !== undefined ? wx + (i > 0 ? (Math.random() - 0.5) * 1.4 : 0) : undefined;
        const oz = wz !== undefined ? wz + (i > 0 ? (Math.random() - 0.5) * 1.4 : 0) : undefined;
        sceneBridgeRef.current?.spawnCitizen(ox, oz, meta);
      }
      const merged = [...citizensMetaRef.current, ...newMetas];
      citizensMetaRef.current = merged;
      setCitizensMeta(merged);
      setCitizenCount(curr + add);
      if (soundEnabledRef.current) citySound.citizen();
      showToast(
        isAr
          ? add === 1
            ? 'تمت إضافة شخص جديد للمدينة!'
            : `تمت إضافة ${add} أشخاص للمدينة!`
          : add === 1
            ? 'Added 1 citizen!'
            : `Added ${add} citizens!`
      );
    },
    [isAr, showToast]
  );

  // Locate a cage tile in the city (or auto-place one on a free spot near the plaza)
  const ensureCageWorldPos = useCallback((): [number, number] => {
    for (const [k, t] of Object.entries(tilesRef.current)) {
      if (t.type === 'cage') {
        const [gx, gz] = parseTileKey(k);
        return gridToWorld(gx, gz);
      }
    }
    // Try empty tiles near center first
    const candidates: Array<[number, number]> = [];
    for (let gx = 4; gx <= 11; gx++) {
      for (let gz = 4; gz <= 11; gz++) {
        if (!tilesRef.current[tileKey(gx, gz)]) candidates.push([gx, gz]);
      }
    }
    if (candidates.length === 0) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        for (let gz = 0; gz < GRID_SIZE; gz++) {
          if (!tilesRef.current[tileKey(gx, gz)]) candidates.push([gx, gz]);
        }
      }
    }
    const [cgx, cgz] = candidates[0] ?? [8, 6];
    const key = tileKey(cgx, cgz);
    const cageTile: TileData = { type: 'cage', colorId: 'slate', floors: 1, rot: 0 };
    const next = { ...tilesRef.current, [key]: cageTile };
    tilesRef.current = next;
    setTiles(next);
    sceneBridgeRef.current?.upsertTile(key, cageTile, true);
    showToast(isAr ? 'تم بناء قفص المشاغبين في المدينة!' : 'Built a Town Cage automatically!');
    return gridToWorld(cgx, cgz);
  }, [isAr, showToast]);

  const handleSelectCitizen = useCallback((id: string) => {
    const meta = citizensMetaRef.current.find((m) => m.id === id);
    if (!meta) return;
    setSelectedKey(null);
    setSelectedCitizenId(id);
    setNameDraft(meta.name);
    if (soundEnabledRef.current) citySound.edit();
  }, []);
  const handleSelectCitizenRef = useRef(handleSelectCitizen);
  handleSelectCitizenRef.current = handleSelectCitizen;

  const handleSaveCitizenName = useCallback(() => {
    const id = selectedCitizenIdRef.current;
    if (!id) return;
    const trimmed = nameDraft.trim().slice(0, 20);
    const next = citizensMetaRef.current.map((m) => (m.id === id ? { ...m, name: trimmed } : m));
    citizensMetaRef.current = next;
    setCitizensMeta(next);
    sceneBridgeRef.current?.renameCitizen(id, trimmed);
    if (soundEnabledRef.current) citySound.edit();
    showToast(
      trimmed
        ? isAr
          ? `تم تسمية الشخص: ${trimmed}`
          : `Named citizen: ${trimmed}`
        : isAr
          ? 'تم إزالة الاسم'
          : 'Name cleared'
    );
  }, [isAr, nameDraft, showToast]);

  const handleToggleCitizenCage = useCallback(() => {
    const id = selectedCitizenIdRef.current;
    if (!id) return;
    const target = citizensMetaRef.current.find((m) => m.id === id);
    if (!target) return;
    const lock = !target.inCage;
    const cagePos = lock ? ensureCageWorldPos() : undefined;
    const next = citizensMetaRef.current.map((m) => (m.id === id ? { ...m, inCage: lock } : m));
    citizensMetaRef.current = next;
    setCitizensMeta(next);
    sceneBridgeRef.current?.setCitizenCaged(id, lock, cagePos);
    if (soundEnabledRef.current) citySound.cage(lock);
    showToast(
      lock
        ? isAr
          ? `🔒 تم وضع ${target.name || 'الشخص'} في القفص!`
          : `🔒 Locked ${target.name || 'citizen'} in the cage!`
        : isAr
          ? `🔓 تم إخراج ${target.name || 'الشخص'} من القفص!`
          : `🔓 Released ${target.name || 'citizen'} from the cage!`
    );
  }, [ensureCageWorldPos, isAr, showToast]);

  const handleTriggerPrank = useCallback(
    (prankId: PrankId) => {
      const id = selectedCitizenIdRef.current;
      if (!id) return;
      const def = PRANK_DEFS.find((p) => p.id === prankId);
      if (!def) return;
      const next = citizensMetaRef.current.map((m) =>
        m.id === id ? { ...m, punishCount: m.punishCount + 1 } : m
      );
      citizensMetaRef.current = next;
      setCitizensMeta(next);
      sceneBridgeRef.current?.triggerPrank(
        id,
        def.id,
        isAr ? def.burstAr : def.burstEn,
        def.accentHex,
        def.duration
      );
      if (soundEnabledRef.current) citySound.prank(def.id);
    },
    [isAr]
  );

  const handleSlapToSun = useCallback(
    (explicitId?: string) => {
      const id = explicitId ?? selectedCitizenIdRef.current;
      if (!id) return;
      const target = citizensMetaRef.current.find((m) => m.id === id);
      if (!target) return;
      // Launch into the Sun & permanently remove from roster so they never return!
      sceneBridgeRef.current?.slapCitizenToSun(id, isAr ? 'طاااخ! للشمس!' : 'SLAP! TO THE SUN!');
      const next = citizensMetaRef.current.filter((m) => m.id !== id);
      citizensMetaRef.current = next;
      setCitizensMeta(next);
      setCitizenCount(next.length);
      if (selectedCitizenIdRef.current === id) setSelectedCitizenId(null);
      if (fpCitizenIdRef.current === id) {
        setFpCitizenId(null);
        setInHouse(false);
        setHouseFloor(1);
      }
      if (soundEnabledRef.current) citySound.slap();
      showToast(
        isAr
          ? `👋 طاااخ! طار ${target.name || 'الشخص'} للشمس وما عاد يرجع!`
          : `👋 SLAP! ${target.name || 'Citizen'} flew into the Sun forever!`
      );
    },
    [isAr, showToast]
  );
  const handleSlapToSunRef = useRef(handleSlapToSun);
  handleSlapToSunRef.current = handleSlapToSun;

  const handleEnterFirstPerson = useCallback(() => {
    const id = selectedCitizenIdRef.current;
    if (!id) return;
    setSelectedCitizenId(null);
    setSelectedKey(null);
    setFpCitizenId(id);
    setInHouse(false);
    setHouseFloor(1);
    sceneBridgeRef.current?.enterFirstPerson(id);
    if (soundEnabledRef.current) citySound.edit();
  }, []);

  const handleExitFirstPerson = useCallback(() => {
    setFpCitizenId(null);
    setInHouse(false);
    setHouseFloor(1);
    setNearHouse(false);
    setNearCitizenName(null);
    sceneBridgeRef.current?.exitFirstPerson();
  }, []);

  // Actions invoked from both Three.js raycast click & UI buttons
  const handleTileAction = useCallback(
    (gx: number, gz: number, wx: number, wz: number) => {
      if (gx < 0 || gx >= GRID_SIZE || gz < 0 || gz >= GRID_SIZE) return;
      const key = tileKey(gx, gz);
      const currTool = toolRef.current;
      const existing = tilesRef.current[key];

      if (currTool === 'citizen') {
        addCitizens(1, wx, wz);
        return;
      }

      if (currTool === 'select') {
        if (existing) {
          setSelectedKey(key);
          if (soundEnabledRef.current) citySound.edit();
        } else {
          setSelectedKey(null);
        }
        return;
      }

      if (currTool === 'erase') {
        if (!existing) return;
        const refund = Math.round(BUILDING_BY_TYPE[existing.type].cost * 0.6);
        const next = { ...tilesRef.current };
        delete next[key];
        tilesRef.current = next;
        setTiles(next);
        setCoins((c) => c + refund);
        if (selectedKeyRef.current === key) setSelectedKey(null);
        sceneBridgeRef.current?.removeTile(key);
        if (soundEnabledRef.current) citySound.demolish();
        return;
      }

      // Build tool
      const bType = activeBuildTypeRef.current;
      const def = BUILDING_BY_TYPE[bType];
      if (!def) return;

      // Clicking an already-placed identical house switches to editing it instead of charging twice
      if (existing && existing.type === bType && def.isHouse) {
        setSelectedKey(key);
        setTool('select');
        if (soundEnabledRef.current) citySound.edit();
        return;
      }

      if (coinsRef.current < def.cost) {
        showToast(isAr ? 'العملات لا تكفي! انتظر الدخل أو اهدم مبنى' : 'Not enough coins!');
        return;
      }

      const refund = existing ? Math.round(BUILDING_BY_TYPE[existing.type].cost * 0.5) : 0;
      const newTile: TileData = {
        type: bType,
        colorId: buildColorRef.current,
        floors: def.defaultFloors,
        rot: buildRotRef.current,
      };
      const next = { ...tilesRef.current, [key]: newTile };
      tilesRef.current = next;
      setTiles(next);
      setCoins((c) => c - def.cost + refund);
      sceneBridgeRef.current?.upsertTile(key, newTile, true);
      if (soundEnabledRef.current) citySound.place();
    },
    [addCitizens, isAr, showToast]
  );

  const handleTileActionRef = useRef(handleTileAction);
  handleTileActionRef.current = handleTileAction;

  // Edit currently selected building
  const updateSelectedTile = useCallback(
    (patch: Partial<TileData>) => {
      const key = selectedKeyRef.current;
      if (!key) return;
      const existing = tilesRef.current[key];
      if (!existing) return;
      const nextType = patch.type ?? existing.type;
      const def = BUILDING_BY_TYPE[nextType];
      const clampedFloors = Math.max(1, Math.min(def.maxFloors, patch.floors ?? existing.floors));
      const updated: TileData = {
        ...existing,
        ...patch,
        type: nextType,
        floors: def.isHouse ? clampedFloors : 1,
        rot: ((patch.rot ?? existing.rot) % 4 + 4) % 4,
      };
      const next = { ...tilesRef.current, [key]: updated };
      tilesRef.current = next;
      setTiles(next);
      sceneBridgeRef.current?.upsertTile(key, updated, true);
      if (soundEnabledRef.current) citySound.edit();
    },
    []
  );

  const demolishSelectedTile = useCallback(() => {
    const key = selectedKeyRef.current;
    if (!key) return;
    const existing = tilesRef.current[key];
    if (!existing) return;
    const refund = Math.round(BUILDING_BY_TYPE[existing.type].cost * 0.6);
    const next = { ...tilesRef.current };
    delete next[key];
    tilesRef.current = next;
    setTiles(next);
    setCoins((c) => c + refund);
    setSelectedKey(null);
    sceneBridgeRef.current?.removeTile(key);
    if (soundEnabledRef.current) citySound.demolish();
  }, []);

  const handleResetStarter = useCallback(() => {
    const starter = createStarterCity();
    const metas = starter.citizensMeta ?? [];
    tilesRef.current = starter.tiles;
    citizensMetaRef.current = metas;
    setTiles(starter.tiles);
    setCoins(starter.coins);
    setCitizenCount(starter.citizenCount);
    setCitizensMeta(metas);
    setDayTime(starter.dayTime);
    setSelectedKey(null);
    setSelectedCitizenId(null);
    setConfirmAction(null);
    sceneBridgeRef.current?.syncAllTiles(starter.tiles, starter.dayTime);
    sceneBridgeRef.current?.syncCitizens(metas);
    sceneBridgeRef.current?.applyDayTime(starter.dayTime);
    sceneBridgeRef.current?.resetCamera();
    if (soundEnabledRef.current) citySound.place();
    showToast(isAr ? 'تمت استعادة القرية الجاهزة' : 'Starter village restored');
  }, [isAr, showToast]);

  const handleClearCity = useCallback(() => {
    tilesRef.current = {};
    citizensMetaRef.current = [];
    setTiles({});
    setCoins(6000);
    setCitizenCount(0);
    setCitizensMeta([]);
    setSelectedKey(null);
    setSelectedCitizenId(null);
    setConfirmAction(null);
    sceneBridgeRef.current?.syncAllTiles({}, dayTimeRef.current);
    sceneBridgeRef.current?.syncCitizens([]);
    if (soundEnabledRef.current) citySound.demolish();
    showToast(isAr ? 'تم مسح الجزيرة للبدء من الصفر' : 'Island cleared');
  }, [isAr, showToast]);

  // Keyboard shortcuts (WASD/Arrows pan, Q/E orbit, R rotate, Escape deselect)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Skip hotkeys while typing a citizen name!
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'KeyR') {
        if (selectedKeyRef.current && toolRef.current === 'select') {
          const existing = tilesRef.current[selectedKeyRef.current];
          if (existing) updateSelectedTile({ rot: existing.rot + 1 });
        } else {
          setBuildRot((r) => (r + 1) % 4);
        }
        if (soundEnabledRef.current) citySound.edit();
      } else if (e.code === 'Escape') {
        setSelectedKey(null);
        setSelectedCitizenId(null);
        setConfirmAction(null);
      } else if (e.code === 'Digit1') {
        setTool('select');
      } else if (e.code === 'Digit2') {
        setTool('build');
      } else if (e.code === 'Digit3') {
        setTool('citizen');
      } else if (e.code === 'Digit4') {
        setTool('erase');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [updateSelectedTile]);

  // Main Three.js scene lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const initLight = LIGHTING[dayTimeRef.current];
    scene.background = new THREE.Color(initLight.sky);
    scene.fog = new THREE.Fog(initLight.fog, 55, 165);

    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.5,
      260
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Lights
    const hemi = new THREE.HemisphereLight(initLight.hemiSky, initLight.hemiGround, initLight.hemiInt);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(initLight.sunColor, initLight.sunInt);
    sun.position.set(...initLight.sunPos);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 140;
    const sc = 36;
    sun.shadow.camera.left = -sc;
    sun.shadow.camera.right = sc;
    sun.shadow.camera.top = sc;
    sun.shadow.camera.bottom = -sc;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    // Glowing visible Sun sphere in the sky (target for Slap-to-Sun!)
    const sunWorldPos = new THREE.Vector3(44, 46, -48);
    const sunSphere = new THREE.Mesh(
      new THREE.SphereGeometry(5.6, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xffe45e })
    );
    sunSphere.position.copy(sunWorldPos);
    scene.add(sunSphere);
    const sunHalo = new THREE.Mesh(
      new THREE.SphereGeometry(8.2, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.28 })
    );
    sunHalo.position.copy(sunWorldPos);
    scene.add(sunHalo);

    // Enterable furnished 2-floor House Interior (tucked cleanly above the sky)
    const interior = buildHouseInterior();
    scene.add(interior.group);

    // Sea plane
    const waterMat = new THREE.MeshStandardMaterial({
      color: initLight.waterColor,
      roughness: 0.25,
      metalness: 0.15,
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), waterMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -2.1;
    scene.add(sea);

    // Island top slab + cliff base
    const grass = new THREE.Mesh(
      new THREE.BoxGeometry(ISLAND_SPAN + 5.2, 1.1, ISLAND_SPAN + 5.2),
      new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.92 })
    );
    grass.position.y = -0.55;
    grass.receiveShadow = true;
    scene.add(grass);

    const sandTrim = new THREE.Mesh(
      new THREE.BoxGeometry(ISLAND_SPAN + 6.4, 0.55, ISLAND_SPAN + 6.4),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.95 })
    );
    sandTrim.position.y = -1.25;
    sandTrim.receiveShadow = true;
    scene.add(sandTrim);

    const cliff = new THREE.Mesh(
      new THREE.BoxGeometry(ISLAND_SPAN + 7.2, 1.9, ISLAND_SPAN + 7.2),
      new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.98 })
    );
    cliff.position.y = -2.4;
    scene.add(cliff);

    // Subtle decorative edge border bushes on island rim
    const rimLeafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.88, flatShading: true });
    const bushGeo = new THREE.DodecahedronGeometry(0.62, 0);
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      for (const side of [-1, 1]) {
        const b1 = new THREE.Mesh(bushGeo, rimLeafMat);
        b1.position.set(i * 6.8, 0.25, side * (HALF_SPAN + 1.55));
        b1.scale.set(1.1, 0.72, 0.95);
        scene.add(b1);
        const b2 = new THREE.Mesh(bushGeo, rimLeafMat);
        b2.position.set(side * (HALF_SPAN + 1.55), 0.25, i * 6.8);
        b2.scale.set(0.95, 0.72, 1.1);
        scene.add(b2);
      }
    }

    // Subtle interactive build grid lines
    const gridHelper = new THREE.GridHelper(ISLAND_SPAN, GRID_SIZE, 0x3f6212, 0x4d7c0f);
    gridHelper.position.y = 0.025;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.28;
    scene.add(gridHelper);

    // Invisible raycast plane covering exactly the buildable grid
    const rayPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(ISLAND_SPAN, ISLAND_SPAN),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    rayPlane.rotation.x = -Math.PI / 2;
    scene.add(rayPlane);

    // Drifting low-poly clouds
    const clouds: THREE.Group[] = [];
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
    const cloudPuffGeo = new THREE.DodecahedronGeometry(2.4, 0);
    for (let i = 0; i < 8; i++) {
      const cg = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
        puff.position.set((p - 1) * 2.1, p === 1 ? 0.6 : 0, (p % 2) * 0.5);
        puff.scale.set(1 + (p === 1 ? 0.28 : 0), 0.55, 0.85);
        cg.add(puff);
      }
      cg.position.set(-55 + i * 16, 22 + (i % 3) * 3.5, -28 + (i % 4) * 18);
      scene.add(cg);
      clouds.push(cg);
    }

    // Hover & selection rings
    const hoverMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const hoverPad = new THREE.Mesh(new THREE.PlaneGeometry(TILE_SIZE - 0.12, TILE_SIZE - 0.12), hoverMat);
    hoverPad.rotation.x = -Math.PI / 2;
    hoverPad.position.y = 0.06;
    hoverPad.visible = false;
    scene.add(hoverPad);

    const hoverBoxMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      wireframe: true,
      transparent: true,
      opacity: 0.62,
    });
    const hoverBox = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE - 0.36, 1.8, TILE_SIZE - 0.36), hoverBoxMat);
    hoverBox.position.y = 0.96;
    hoverBox.visible = false;
    scene.add(hoverBox);

    const selectRingMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    const selectRing = new THREE.Mesh(
      new THREE.RingGeometry(TILE_SIZE * 0.44, TILE_SIZE * 0.52, 4),
      selectRingMat
    );
    selectRing.rotation.x = -Math.PI / 2;
    selectRing.rotation.z = Math.PI / 4;
    selectRing.position.y = 0.16;
    selectRing.visible = false;
    scene.add(selectRing);

    // Tile mesh container + pop-in animation map
    const tilesGroup = new THREE.Group();
    scene.add(tilesGroup);
    const tileMeshes = new Map<string, THREE.Group>();
    const popTimers = new Map<string, number>();

    const upsertTile = (key: string, data: TileData, pop = false) => {
      const old = tileMeshes.get(key);
      if (old) {
        tilesGroup.remove(old);
        disposeObjectTree(old);
      }
      const mesh = buildCityTileMesh(data, dayTimeRef.current === 'night');
      const [gx, gz] = parseTileKey(key);
      const [wx, wz] = gridToWorld(gx, gz);
      mesh.position.set(wx, 0, wz);
      if (pop) {
        mesh.scale.set(0.25, 0.25, 0.25);
        popTimers.set(key, 0.01);
      }
      tilesGroup.add(mesh);
      tileMeshes.set(key, mesh);
    };

    const removeTile = (key: string) => {
      const old = tileMeshes.get(key);
      if (old) {
        tilesGroup.remove(old);
        disposeObjectTree(old);
        tileMeshes.delete(key);
        popTimers.delete(key);
      }
    };

    const syncAllTiles = (nextTiles: Record<string, TileData>, _dt: CityDayTime) => {
      for (const [, old] of tileMeshes) {
        tilesGroup.remove(old);
        disposeObjectTree(old);
      }
      tileMeshes.clear();
      popTimers.clear();
      for (const [key, data] of Object.entries(nextTiles)) {
        upsertTile(key, data, false);
      }
    };

    // Citizens
    const citizensGroup = new THREE.Group();
    scene.add(citizensGroup);
    const citizens: BuiltCitizen[] = [];
    const citizenHitTargets: THREE.Object3D[] = [];

    const findCageWorldPos = (): [number, number] | null => {
      for (const [k, t] of Object.entries(tilesRef.current)) {
        if (t.type === 'cage') {
          const [gx, gz] = parseTileKey(k);
          return gridToWorld(gx, gz);
        }
      }
      return null;
    };

    const spawnCitizen = (wx?: number, wz?: number, meta?: CitizenMeta) => {
      const c = buildCitizenMesh(meta);
      let sx = wx;
      let sz = wz;
      const cagePos = c.inCage ? findCageWorldPos() : null;
      if (cagePos) {
        sx = cagePos[0] + (Math.random() - 0.5) * 1.1;
        sz = cagePos[1] + (Math.random() - 0.5) * 1.1;
      } else if (sx === undefined || sz === undefined) {
        const [rx, rz] = pickRandomWalkTarget(tilesRef.current);
        sx = rx;
        sz = rz;
      }
      c.x = THREE.MathUtils.clamp(sx, -HALF_SPAN + 0.8, HALF_SPAN - 0.8);
      c.z = THREE.MathUtils.clamp(sz, -HALF_SPAN + 0.8, HALF_SPAN - 0.8);
      if (cagePos) {
        c.tx = cagePos[0] + (Math.random() - 0.5) * 1.2;
        c.tz = cagePos[1] + (Math.random() - 0.5) * 1.2;
      } else {
        const [tx, tz] = pickRandomWalkTarget(tilesRef.current);
        c.tx = tx;
        c.tz = tz;
      }
      c.group.position.set(c.x, 0.08, c.z);
      citizensGroup.add(c.group);
      citizens.push(c);
      citizenHitTargets.push(c.hitCylinder);
    };

    const syncCitizens = (metas: CitizenMeta[]) => {
      while (citizens.length > 0) {
        const popped = citizens.pop();
        if (popped) {
          citizensGroup.remove(popped.group);
          disposeObjectTree(popped.group);
        }
      }
      citizenHitTargets.length = 0;
      for (const m of metas) {
        spawnCitizen(undefined, undefined, m);
      }
    };

    const renameCitizen = (id: string, name: string) => {
      const c = citizens.find((item) => item.id === id);
      if (c) setCitizenNameLabel(c, name, c.inCage);
    };

    const setCitizenCaged = (id: string, caged: boolean, cageWorld?: [number, number]) => {
      const c = citizens.find((item) => item.id === id);
      if (!c) return;
      setCitizenNameLabel(c, c.name, caged);
      if (caged) {
        const pos = cageWorld ?? findCageWorldPos() ?? [0, 0];
        c.x = pos[0] + (Math.random() - 0.5) * 1.1;
        c.z = pos[1] + (Math.random() - 0.5) * 1.1;
        c.tx = pos[0] + (Math.random() - 0.5) * 1.2;
        c.tz = pos[1] + (Math.random() - 0.5) * 1.2;
        c.dizzyCenterX = pos[0];
        c.dizzyCenterZ = pos[1];
        c.group.position.set(c.x, 0.08, c.z);
      } else {
        const pos = findCageWorldPos();
        if (pos) {
          c.x = pos[0];
          c.z = pos[1] + 2.2;
          c.group.position.set(c.x, 0.08, c.z);
        }
        const [ntx, ntz] = pickRandomWalkTarget(tilesRef.current);
        c.tx = ntx;
        c.tz = ntz;
      }
    };

    const triggerPrank = (id: string, prankId: PrankId, burstText: string, colorHex: string, duration: number) => {
      const c = citizens.find((item) => item.id === id);
      if (!c) return;
      // Clear any previous prop visibility
      c.iceMesh.visible = false;
      c.anvilMesh.visible = false;
      c.ringMesh.visible = false;
      c.pieMesh.visible = false;
      c.bodyRoot.scale.set(1, 1, 1);
      c.bodyRoot.position.set(0, 0, 0);
      c.bodyRoot.rotation.set(0, 0, 0);

      c.prank = prankId;
      c.prankTimer = 0.001;
      c.prankDuration = duration;
      c.dizzyCenterX = c.x;
      c.dizzyCenterZ = c.z;
      setCitizenBurstLabel(c, burstText, colorHex);

      if (prankId === 'freeze') c.iceMesh.visible = true;
      if (prankId === 'pie') c.pieMesh.visible = true;
      if (prankId === 'anvil') {
        c.anvilMesh.visible = true;
        c.anvilMesh.position.y = 4.5;
      }
      if (prankId === 'zap' || prankId === 'spin' || prankId === 'alarm') {
        (c.ringMesh.material as THREE.MeshBasicMaterial).color.set(colorHex);
        c.ringMesh.visible = true;
      }
    };

    const slapCitizenToSun = (id: string, burstText: string) => {
      const c = citizens.find((item) => item.id === id);
      if (!c || c.slappedToSun) return;
      c.slappedToSun = true;
      c.slapTime = 0;
      c.slapStartX = c.x;
      c.slapStartZ = c.z;
      c.slapTargetX = sunWorldPos.x;
      c.slapTargetY = sunWorldPos.y;
      c.slapTargetZ = sunWorldPos.z;
      c.prank = null;
      setCitizenBurstLabel(c, burstText, '#fb923c');
      c.burstSprite.visible = true;
      // Remove from raycast targets immediately so they cannot be clicked again
      const hitIdx = citizenHitTargets.indexOf(c.hitCylinder);
      if (hitIdx >= 0) citizenHitTargets.splice(hitIdx, 1);
    };

    // First-Person Citizen & 2-Floor House Interior State
    const fpState = {
      active: false,
      citizenId: null as string | null,
      x: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      inHouse: false,
      floor: 1 as 1 | 2,
      savedCityX: 0,
      savedCityZ: 0,
      nearHouseKey: null as string | null,
      nearCitizenId: null as string | null,
    };

    const findNearestHouse = (px: number, pz: number): { key: string; tile: TileData; wx: number; wz: number } | null => {
      let best: { key: string; tile: TileData; wx: number; wz: number; d: number } | null = null;
      for (const [k, t] of Object.entries(tilesRef.current)) {
        const def = BUILDING_BY_TYPE[t.type];
        if (!def?.isHouse) continue;
        const [gx, gz] = k.split(',').map(Number);
        const [wx, wz] = gridToWorld(gx, gz);
        const d = Math.hypot(wx - px, wz - pz);
        if (d < 4.1 && (!best || d < best.d)) {
          best = { key: k, tile: t, wx, wz, d };
        }
      }
      return best ? { key: best.key, tile: best.tile, wx: best.wx, wz: best.wz } : null;
    };

    const enterFirstPerson = (id: string) => {
      const c = citizens.find((item) => item.id === id);
      if (!c) return;
      fpState.active = true;
      fpState.citizenId = id;
      fpState.x = c.x;
      fpState.z = c.z;
      fpState.yaw = c.group.rotation.y + Math.PI;
      fpState.pitch = 0;
      fpState.inHouse = false;
      fpState.floor = 1;
      c.group.visible = false;
      hoverPad.visible = false;
      hoverBox.visible = false;
      selectRing.visible = false;
      interior.group.visible = false;
    };

    const exitFirstPerson = () => {
      if (fpState.citizenId) {
        const c = citizens.find((item) => item.id === fpState.citizenId);
        if (c && !c.slappedToSun) {
          c.x = fpState.inHouse ? fpState.savedCityX : fpState.x;
          c.z = fpState.inHouse ? fpState.savedCityZ : fpState.z;
          c.group.position.set(c.x, 0.08, c.z);
          c.group.visible = true;
        }
      }
      fpState.active = false;
      fpState.citizenId = null;
      fpState.inHouse = false;
      fpState.floor = 1;
      fpState.nearHouseKey = null;
      fpState.nearCitizenId = null;
      interior.group.visible = false;
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.near = 55;
        scene.fog.far = 165;
      }
    };

    const enterNearestHouse = () => {
      if (!fpState.active || fpState.inHouse) return;
      const h = findNearestHouse(fpState.x, fpState.z);
      if (!h) return;
      const colorDef = HOUSE_COLORS.find((hc) => hc.id === h.tile.colorId) ?? HOUSE_COLORS[0];
      interior.setAccentColor(colorDef.swatchHex);
      interior.group.visible = true;
      fpState.savedCityX = fpState.x;
      fpState.savedCityZ = fpState.z;
      fpState.inHouse = true;
      fpState.floor = 1;
      fpState.x = INTERIOR_DOOR.x;
      fpState.z = INTERIOR_DOOR.z - 0.6;
      fpState.yaw = 0;
      fpState.pitch = -0.05;
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.near = 800;
        scene.fog.far = 1200;
      }
      setInHouse(true);
      setHouseFloor(1);
      if (soundEnabledRef.current) citySound.edit();
    };

    const exitHouse = () => {
      if (!fpState.active || !fpState.inHouse) return;
      fpState.inHouse = false;
      fpState.floor = 1;
      fpState.x = fpState.savedCityX;
      fpState.z = fpState.savedCityZ;
      interior.group.visible = false;
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.near = 55;
        scene.fog.far = 165;
      }
      setInHouse(false);
      setHouseFloor(1);
      if (soundEnabledRef.current) citySound.edit();
    };

    const toggleHouseFloor = () => {
      if (!fpState.active || !fpState.inHouse) return;
      const nextFloor: 1 | 2 = fpState.floor === 1 ? 2 : 1;
      fpState.floor = nextFloor;
      if (nextFloor === 2) {
        fpState.x = 1.6;
        fpState.z = -1.8;
      } else {
        fpState.x = 1.6;
        fpState.z = 1.6;
      }
      setHouseFloor(nextFloor);
      if (soundEnabledRef.current) citySound.place();
    };

    const slapNearestInFp = () => {
      if (!fpState.active || fpState.inHouse) return;
      let best: BuiltCitizen | null = null;
      let bestDist = 4.8;
      for (const c of citizens) {
        if (c.id === fpState.citizenId || c.slappedToSun) continue;
        const d = Math.hypot(c.x - fpState.x, c.z - fpState.z);
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      if (!best) return;
      handleSlapToSunRef.current(best.id);
    };

    // Mini animated cars that cruise along built road tiles
    const carsGroup = new THREE.Group();
    scene.add(carsGroup);
    const carColors = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xf8fafc, 0xa855f7];
    const cars: CarEntity[] = [];
    for (let i = 0; i < 6; i++) {
      const cg = buildMiniCarMesh(carColors[i % carColors.length]);
      cg.visible = false;
      carsGroup.add(cg);
      cars.push({ group: cg, x: 0, z: 0, tx: 0, tz: 0, speed: 3.1 + (i % 3) * 0.55 });
    }

    const applyDayTime = (dt: CityDayTime) => {
      const p = LIGHTING[dt];
      (scene.background as THREE.Color).setHex(p.sky);
      (scene.fog as THREE.Fog).color.setHex(p.fog);
      hemi.color.setHex(p.hemiSky);
      hemi.groundColor.setHex(p.hemiGround);
      hemi.intensity = p.hemiInt;
      sun.color.setHex(p.sunColor);
      sun.intensity = p.sunInt;
      sun.position.set(...p.sunPos);
      waterMat.color.setHex(p.waterColor);
    };

    const setSelectedRing = (key: string | null) => {
      if (!key) {
        selectRing.visible = false;
        return;
      }
      const [gx, gz] = parseTileKey(key);
      const [wx, wz] = gridToWorld(gx, gz);
      selectRing.position.set(wx, 0.16, wz);
      selectRing.visible = true;
    };

    // Initial population
    syncAllTiles(tilesRef.current, dayTimeRef.current);
    syncCitizens(citizensMetaRef.current);
    setSelectedRing(selectedKeyRef.current);

    // Camera orbit state
    const camState = {
      targetX: 0,
      targetZ: 0,
      yaw: Math.PI * 0.25,
      pitch: 0.72,
      dist: 42,
      goalYaw: Math.PI * 0.25,
      goalPitch: 0.72,
      goalDist: 42,
    };

    const adjustZoom = (delta: number) => {
      camState.goalDist = THREE.MathUtils.clamp(camState.goalDist + delta, 16, 76);
    };

    const resetCamera = () => {
      camState.targetX = 0;
      camState.targetZ = 0;
      camState.goalYaw = Math.PI * 0.25;
      camState.goalPitch = 0.72;
      camState.goalDist = 42;
    };

    sceneBridgeRef.current = {
      syncAllTiles,
      upsertTile,
      removeTile,
      spawnCitizen,
      syncCitizens,
      renameCitizen,
      setCitizenCaged,
      triggerPrank,
      slapCitizenToSun,
      enterFirstPerson,
      exitFirstPerson,
      enterNearestHouse,
      exitHouse,
      toggleHouseFloor,
      slapNearestInFp,
      applyDayTime,
      setSelectedRing,
      adjustZoom,
      resetCamera,
    };

    // Raycaster & pointer interaction
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const hoveredGrid = { valid: false, gx: -1, gz: -1, wx: 0, wz: 0 };

    const updateHoverFromEvent = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(rayPlane, false);
      if (hits.length > 0) {
        const pt = hits[0].point;
        const gx = Math.floor((pt.x + HALF_SPAN) / TILE_SIZE);
        const gz = Math.floor((pt.z + HALF_SPAN) / TILE_SIZE);
        if (gx >= 0 && gx < GRID_SIZE && gz >= 0 && gz < GRID_SIZE) {
          const [wx, wz] = gridToWorld(gx, gz);
          hoveredGrid.valid = true;
          hoveredGrid.gx = gx;
          hoveredGrid.gz = gz;
          hoveredGrid.wx = pt.x;
          hoveredGrid.wz = pt.z;

          const col =
            toolRef.current === 'erase'
              ? 0xf43f5e
              : toolRef.current === 'select'
                ? 0xfbbf24
                : toolRef.current === 'citizen'
                  ? 0x38bdf8
                  : 0x22c55e;
          hoverMat.color.setHex(col);
          hoverBoxMat.color.setHex(col);
          hoverPad.position.set(wx, 0.06, wz);
          hoverBox.position.set(wx, 0.96, wz);
          hoverPad.visible = true;
          hoverBox.visible = toolRef.current === 'build';
          return;
        }
      }
      hoveredGrid.valid = false;
      hoverPad.visible = false;
      hoverBox.visible = false;
    };

    let pointerDown = false;
    let isOrbiting = false;
    let dragDist = 0;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      pointerDown = true;
      dragDist = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      isOrbiting = e.button === 2 || e.button === 1 || e.shiftKey || orbitDragModeRef.current;
    };

    const onPointerMove = (e: PointerEvent) => {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      if (pointerDown) {
        dragDist += Math.hypot(dx, dy);
        if (fpState.active) {
          fpState.yaw -= dx * 0.0055;
          fpState.pitch = THREE.MathUtils.clamp(fpState.pitch - dy * 0.0045, -0.75, 0.75);
          return;
        }
        if (isOrbiting) {
          camState.goalYaw -= dx * 0.0075;
          camState.goalPitch = THREE.MathUtils.clamp(camState.goalPitch + dy * 0.006, 0.28, 1.32);
          return;
        }
      }
      if (fpState.active) return;
      updateHoverFromEvent(e);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (fpState.active) {
        pointerDown = false;
        isOrbiting = false;
        return;
      }
      if (pointerDown && !isOrbiting && dragDist < 7 && e.button === 0) {
        updateHoverFromEvent(e);
        // Priority: in Select mode, check if the player clicked a walking or caged citizen!
        if (toolRef.current === 'select' && citizenHitTargets.length > 0) {
          const citHits = raycaster.intersectObjects(citizenHitTargets, false);
          if (citHits.length > 0) {
            const cid = citHits[0].object.userData?.citizenId as string | undefined;
            if (cid) {
              handleSelectCitizenRef.current(cid);
              pointerDown = false;
              isOrbiting = false;
              return;
            }
          }
        }
        if (hoveredGrid.valid) {
          if (toolRef.current === 'select') setSelectedCitizenId(null);
          handleTileActionRef.current(hoveredGrid.gx, hoveredGrid.gz, hoveredGrid.wx, hoveredGrid.wz);
        }
      }
      pointerDown = false;
      isOrbiting = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      adjustZoom(e.deltaY * 0.025);
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    // Keyboard pan & orbit state
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keys.add(e.code);
      if (fpState.active) {
        if (e.code === 'Escape') {
          exitFirstPerson();
          setFpCitizenId(null);
          setInHouse(false);
          setHouseFloor(1);
          setNearHouse(false);
          setNearCitizenName(null);
        } else if (e.code === 'KeyE') {
          if (fpState.inHouse) exitHouse();
          else enterNearestHouse();
        } else if (e.code === 'KeyF') {
          if (fpState.inHouse) toggleHouseFloor();
          else slapNearestInFp();
        } else if (e.code === 'KeyK') {
          slapNearestInFp();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onBlur = () => keys.clear();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    // Resize observer
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation loop (zero GC churn)
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastRoadSync = 0;
    let roadPts: Array<[number, number]> = getRoadCoords(tilesRef.current);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      if (fpState.active) {
        // First-Person Citizen Eye-Level Camera & Controls!
        if (keys.has('KeyQ')) fpState.yaw += dt * 1.9;
        if (keys.has('ArrowLeft')) fpState.yaw += dt * 1.7;
        if (keys.has('ArrowRight')) fpState.yaw -= dt * 1.7;
        const moveSpd = (fpState.inHouse ? 4.4 : 6.2) * dt;
        const fX = -Math.sin(fpState.yaw);
        const fZ = -Math.cos(fpState.yaw);
        const rX = Math.cos(fpState.yaw);
        const rZ = -Math.sin(fpState.yaw);
        if (keys.has('KeyW') || keys.has('ArrowUp')) {
          fpState.x += fX * moveSpd;
          fpState.z += fZ * moveSpd;
        }
        if (keys.has('KeyS') || keys.has('ArrowDown')) {
          fpState.x -= fX * moveSpd;
          fpState.z -= fZ * moveSpd;
        }
        if (keys.has('KeyA')) {
          fpState.x -= rX * moveSpd;
          fpState.z -= rZ * moveSpd;
        }
        if (keys.has('KeyD')) {
          fpState.x += rX * moveSpd;
          fpState.z += rZ * moveSpd;
        }

        if (fpState.inHouse) {
          fpState.x = THREE.MathUtils.clamp(fpState.x, -INTERIOR_HALF_W, INTERIOR_HALF_W);
          fpState.z = THREE.MathUtils.clamp(fpState.z, -INTERIOR_HALF_D, INTERIOR_HALF_D);
          const eyeY = INTERIOR_ORIGIN_Y + (fpState.floor === 2 ? INTERIOR_FLOOR2_OFFSET : 0) + 1.65;
          camera.position.set(fpState.x, eyeY, fpState.z);
          camera.lookAt(
            fpState.x - Math.sin(fpState.yaw) * 4,
            eyeY + Math.sin(fpState.pitch) * 4,
            fpState.z - Math.cos(fpState.yaw) * 4
          );
          if (fpState.nearHouseKey !== null) {
            fpState.nearHouseKey = null;
            setNearHouse(false);
          }
          if (fpState.nearCitizenId !== null) {
            fpState.nearCitizenId = null;
            setNearCitizenName(null);
          }
        } else {
          fpState.x = THREE.MathUtils.clamp(fpState.x, -HALF_SPAN + 0.8, HALF_SPAN - 0.8);
          fpState.z = THREE.MathUtils.clamp(fpState.z, -HALF_SPAN + 0.8, HALF_SPAN - 0.8);
          const eyeY = 1.48;
          camera.position.set(fpState.x, eyeY, fpState.z);
          camera.lookAt(
            fpState.x - Math.sin(fpState.yaw) * 4,
            eyeY + Math.sin(fpState.pitch) * 4,
            fpState.z - Math.cos(fpState.yaw) * 4
          );
          // Check nearby house for Enter button
          const nh = findNearestHouse(fpState.x, fpState.z);
          const nhKey = nh ? nh.key : null;
          if (nhKey !== fpState.nearHouseKey) {
            fpState.nearHouseKey = nhKey;
            setNearHouse(Boolean(nhKey));
          }
          // Check nearby citizen for Slap button
          let nearC: BuiltCitizen | null = null;
          let nd = 4.6;
          for (const c of citizens) {
            if (c.id === fpState.citizenId || c.slappedToSun) continue;
            const d = Math.hypot(c.x - fpState.x, c.z - fpState.z);
            if (d < nd) {
              nd = d;
              nearC = c;
            }
          }
          const nearCid = nearC ? nearC.id : null;
          if (nearCid !== fpState.nearCitizenId) {
            fpState.nearCitizenId = nearCid;
            setNearCitizenName(nearC ? nearC.name || (isAr ? 'مواطن' : 'Citizen') : null);
          }
        }
      } else {
        // Camera keyboard pan & orbit
        if (keys.has('KeyQ')) camState.goalYaw -= dt * 1.45;
        if (keys.has('KeyE')) camState.goalYaw += dt * 1.45;
        const panSpeed = dt * (camState.dist * 0.55);
        const fwdX = -Math.sin(camState.yaw);
        const fwdZ = -Math.cos(camState.yaw);
        const rightX = Math.cos(camState.yaw);
        const rightZ = -Math.sin(camState.yaw);
        if (keys.has('KeyW') || keys.has('ArrowUp')) {
          camState.targetX += fwdX * panSpeed;
          camState.targetZ += fwdZ * panSpeed;
        }
        if (keys.has('KeyS') || keys.has('ArrowDown')) {
          camState.targetX -= fwdX * panSpeed;
          camState.targetZ -= fwdZ * panSpeed;
        }
        if (keys.has('KeyA') || keys.has('ArrowLeft')) {
          camState.targetX -= rightX * panSpeed;
          camState.targetZ -= rightZ * panSpeed;
        }
        if (keys.has('KeyD') || keys.has('ArrowRight')) {
          camState.targetX += rightX * panSpeed;
          camState.targetZ += rightZ * panSpeed;
        }
        camState.targetX = THREE.MathUtils.clamp(camState.targetX, -HALF_SPAN, HALF_SPAN);
        camState.targetZ = THREE.MathUtils.clamp(camState.targetZ, -HALF_SPAN, HALF_SPAN);

        const lerpK = 1 - Math.exp(-8 * dt);
        camState.yaw = THREE.MathUtils.lerp(camState.yaw, camState.goalYaw, lerpK);
        camState.pitch = THREE.MathUtils.lerp(camState.pitch, camState.goalPitch, lerpK);
        camState.dist = THREE.MathUtils.lerp(camState.dist, camState.goalDist, lerpK);

        const horiz = Math.cos(camState.pitch) * camState.dist;
        camera.position.set(
          camState.targetX + Math.sin(camState.yaw) * horiz,
          Math.sin(camState.pitch) * camState.dist,
          camState.targetZ + Math.cos(camState.yaw) * horiz
        );
        camera.lookAt(camState.targetX, 0.4, camState.targetZ);
      }

      // Building pop-in animations
      for (const [k, t] of popTimers) {
        const mesh = tileMeshes.get(k);
        if (!mesh) {
          popTimers.delete(k);
          continue;
        }
        const nt = t + dt * 4.2;
        if (nt >= 1) {
          mesh.scale.set(1, 1, 1);
          popTimers.delete(k);
        } else {
          // Elastic-feel overshoot curve
          const s = 1 - Math.pow(1 - nt, 3) + Math.sin(nt * Math.PI) * 0.14;
          mesh.scale.set(s, s, s);
          popTimers.set(k, nt);
        }
      }

      // Fountain water jet gentle bobbing & selection ring pulse
      for (const mesh of tileMeshes.values()) {
        const jet = mesh.getObjectByName('fountainJet');
        if (jet) {
          const pulse = 0.85 + Math.sin(elapsed * 5.2 + mesh.position.x) * 0.18;
          jet.scale.set(1, pulse, 1);
        }
      }
      if (selectRing.visible) {
        const p = 1 + Math.sin(elapsed * 4.5) * 0.045;
        selectRing.scale.set(p, p, 1);
      }

      // Drifting clouds
      for (let i = 0; i < clouds.length; i++) {
        clouds[i].position.x += dt * (0.65 + (i % 3) * 0.2);
        if (clouds[i].position.x > 72) clouds[i].position.x = -72;
      }

      // Walking / caged citizens + Slap-to-Sun + 10 bloodless cartoon prank animations
      for (let i = citizens.length - 1; i >= 0; i--) {
        const c = citizens[i];
        // Slapped to the Sun — spins & shrinks all the way into the Sun and permanently vanishes!
        if (c.slappedToSun) {
          c.slapTime = (c.slapTime ?? 0) + dt;
          const t = Math.min(1, c.slapTime / 1.9);
          const ease = t * t * (1.6 - 0.6 * t);
          const sx = c.slapStartX ?? c.x;
          const sz = c.slapStartZ ?? c.z;
          const tx = c.slapTargetX ?? sunWorldPos.x;
          const ty = c.slapTargetY ?? sunWorldPos.y;
          const tz = c.slapTargetZ ?? sunWorldPos.z;
          const arcY = Math.sin(t * Math.PI) * 14;
          c.group.position.set(
            THREE.MathUtils.lerp(sx, tx, ease),
            THREE.MathUtils.lerp(0.08, ty, ease) + arcY,
            THREE.MathUtils.lerp(sz, tz, ease)
          );
          c.bodyRoot.rotation.x += dt * 15;
          c.bodyRoot.rotation.y += dt * 20;
          c.bodyRoot.rotation.z += dt * 12;
          const sc = Math.max(0.03, 1 - t * 0.92);
          c.bodyRoot.scale.setScalar(sc);
          c.burstSprite.position.y = 1.9;
          if (t >= 1) {
            citizensGroup.remove(c.group);
            disposeObjectTree(c.group);
            citizens.splice(i, 1);
          }
          continue;
        }
        if (fpState.active && c.id === fpState.citizenId) continue;
        const cagePos = c.inCage ? findCageWorldPos() : null;

        // Active cartoon prank animation!
        if (c.prank) {
          c.prankTimer += dt;
          const t = c.prankTimer;
          const norm = Math.min(1, t / Math.max(0.1, c.prankDuration));
          c.burstSprite.position.y = 1.68 + Math.sin(t * 14) * 0.14;

          if (c.prank === 'tickle') {
            c.bodyRoot.position.x = Math.sin(t * 48) * 0.1;
            c.bodyRoot.rotation.z = Math.sin(t * 36) * 0.25;
            c.leftArm.rotation.x = Math.sin(t * 42) * 1.4 - 1.2;
            c.rightArm.rotation.x = -Math.sin(t * 42) * 1.4 - 1.2;
          } else if (c.prank === 'spin') {
            c.bodyRoot.rotation.y += dt * 18;
            c.bodyRoot.position.y = Math.sin(norm * Math.PI) * 0.7;
            c.ringMesh.scale.setScalar(1 + Math.sin(t * 16) * 0.35);
            c.ringMesh.position.y = 0.25 + (t % 0.7) * 1.2;
          } else if (c.prank === 'bounce') {
            const hop = Math.abs(Math.sin(t * 7.5));
            c.bodyRoot.position.y = hop * 1.95;
            const sy = hop < 0.15 ? 0.65 : 1 + hop * 0.2;
            c.bodyRoot.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
          } else if (c.prank === 'zap') {
            c.bodyRoot.position.x = Math.sin(t * 60) * 0.08;
            c.bodyRoot.position.z = Math.cos(t * 54) * 0.08;
            c.ringMesh.visible = Math.floor(t * 18) % 2 === 0;
            c.ringMesh.scale.setScalar(1 + Math.sin(t * 25) * 0.4);
          } else if (c.prank === 'pie') {
            c.bodyRoot.rotation.z = Math.sin(t * 7) * 0.35;
            c.bodyRoot.position.y = Math.abs(Math.sin(t * 5)) * 0.18;
          } else if (c.prank === 'freeze') {
            c.bodyRoot.position.x = Math.sin(t * 42) * 0.035;
            c.iceMesh.scale.setScalar(1 - Math.max(0, norm - 0.85) * 3);
          } else if (c.prank === 'alarm') {
            c.bodyRoot.position.y = Math.abs(Math.sin(t * 11)) * 0.65;
            const rs = 0.6 + ((t * 2.8) % 2.2);
            c.ringMesh.scale.setScalar(rs);
            c.ringMesh.position.y = 0.6;
          } else if (c.prank === 'shrink') {
            const sc = norm < 0.82 ? 0.38 : 0.38 + ((norm - 0.82) / 0.18) * 0.62;
            c.bodyRoot.scale.setScalar(sc);
            c.bodyRoot.position.y = Math.abs(Math.sin(t * 10)) * 0.25;
          } else if (c.prank === 'dizzy') {
            const ang = t * 5.2;
            const rad = c.inCage ? 0.72 : 1.35;
            c.x = c.dizzyCenterX + Math.cos(ang) * rad;
            c.z = c.dizzyCenterZ + Math.sin(ang) * rad;
            c.group.position.set(c.x, 0.08, c.z);
            c.group.rotation.y = -ang;
            c.leftArm.rotation.x = -1.3;
            c.rightArm.rotation.x = -1.3;
            const stride = Math.sin(t * 20) * 0.7;
            c.leftLeg.rotation.x = stride;
            c.rightLeg.rotation.x = -stride;
          } else if (c.prank === 'anvil') {
            if (norm < 0.2) {
              c.anvilMesh.position.y = THREE.MathUtils.lerp(4.5, 0.42, norm / 0.2);
            } else if (norm < 0.78) {
              c.anvilMesh.position.y = 0.42;
              c.bodyRoot.scale.set(1.38, 0.22, 1.38);
            } else {
              c.anvilMesh.visible = false;
              const rec = (norm - 0.78) / 0.22;
              const sy = THREE.MathUtils.lerp(0.22, 1.0, rec);
              c.bodyRoot.scale.set(THREE.MathUtils.lerp(1.38, 1.0, rec), sy, THREE.MathUtils.lerp(1.38, 1.0, rec));
            }
          }

          if (c.prankTimer >= c.prankDuration) {
            c.prank = null;
            c.iceMesh.visible = false;
            c.anvilMesh.visible = false;
            c.ringMesh.visible = false;
            c.pieMesh.visible = false;
            c.burstSprite.visible = false;
            c.bodyRoot.scale.set(1, 1, 1);
            c.bodyRoot.position.set(0, 0, 0);
            c.bodyRoot.rotation.set(0, 0, 0);
          }
          continue;
        }

        // Normal walking or pacing nervously inside cage
        const dx = c.tx - c.x;
        const dz = c.tz - c.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.25) {
          if (cagePos) {
            c.tx = cagePos[0] + (Math.random() - 0.5) * 1.4;
            c.tz = cagePos[1] + (Math.random() - 0.5) * 1.4;
          } else {
            const [ntx, ntz] = pickRandomWalkTarget(tilesRef.current);
            c.tx = ntx;
            c.tz = ntz;
          }
        } else {
          const walkSpeed = c.inCage ? c.speed * 0.72 : c.speed;
          const step = Math.min(dist, walkSpeed * dt);
          c.x += (dx / dist) * step;
          c.z += (dz / dist) * step;
          c.group.position.set(c.x, 0.08, c.z);
          c.group.rotation.y = Math.atan2(dx, dz);
        }
        const stride = Math.sin(elapsed * (5.2 + c.speed * 1.4) + c.phase) * 0.48;
        c.leftLeg.rotation.x = stride;
        c.rightLeg.rotation.x = -stride;
        c.leftArm.rotation.x = -stride * 0.8;
        c.rightArm.rotation.x = stride * 0.8;
      }

      // Periodically refresh road coordinates for cars
      if (elapsed - lastRoadSync > 1.2) {
        lastRoadSync = elapsed;
        roadPts = getRoadCoords(tilesRef.current);
      }
      const activeCarCount = roadPts.length >= 2 ? Math.min(cars.length, Math.max(1, Math.floor(roadPts.length / 2.2))) : 0;
      for (let i = 0; i < cars.length; i++) {
        const car = cars[i];
        if (i >= activeCarCount) {
          car.group.visible = false;
          continue;
        }
        if (!car.group.visible) {
          const s = roadPts[Math.floor(Math.random() * roadPts.length)];
          const e = roadPts[Math.floor(Math.random() * roadPts.length)];
          car.x = s[0];
          car.z = s[1];
          car.tx = e[0];
          car.tz = e[1];
          car.group.visible = true;
        }
        const dx = car.tx - car.x;
        const dz = car.tz - car.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.35) {
          const next = roadPts[Math.floor(Math.random() * roadPts.length)];
          car.tx = next[0];
          car.tz = next[1];
        } else {
          const step = Math.min(dist, car.speed * dt);
          car.x += (dx / dist) * step;
          car.z += (dz / dist) * step;
          car.group.position.set(car.x, 0.08, car.z);
          car.group.rotation.y = Math.atan2(dx, dz);
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      sceneBridgeRef.current = null;
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      interior.dispose();
      disposeObjectTree(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const selectedTile = selectedKey ? tiles[selectedKey] ?? null : null;
  const selectedDef = selectedTile ? BUILDING_BY_TYPE[selectedTile.type] : null;
  const activeBuildDef = BUILDING_BY_TYPE[activeBuildType];
  const selectedCitizen = selectedCitizenId
    ? citizensMeta.find((m) => m.id === selectedCitizenId) ?? null
    : null;
  const jailedCount = citizensMeta.filter((m) => m.inCage).length;

  return (
    <div
      className="fixed inset-0 h-screen w-screen overflow-hidden select-none bg-sky-200 font-sans text-slate-900"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Fullscreen 3D Canvas */}
      <div ref={mountRef} className="h-full w-full cursor-pointer" />

      {/* Top HUD Bar */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 p-3 sm:p-4">
        {/* Left: Back + Title */}
        <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-white/20 bg-slate-950/88 px-3 py-2 text-white shadow-xl">
          <button
            type="button"
            onClick={onExit}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
            title={isAr ? 'رجوع' : 'Back'}
          >
            <BackIcon className="h-4 w-4" />
          </button>
          <div className="px-1">
            <div className="flex items-center gap-1.5 text-sm font-bold leading-tight">
              <Building2 className="h-4 w-4 text-emerald-400" />
              <span>{isAr ? 'ابنِ مدينتك 3D' : 'Build a City 3D'}</span>
            </div>
            <p className="text-[11px] text-slate-300">
              {isAr ? 'اسحب باليمين للتدوير · WASD للتحرك' : 'Right-drag orbit · WASD pan'}
            </p>
          </div>
        </div>

        {/* Center: Live Stats */}
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/20 bg-slate-950/88 px-4 py-2 text-xs font-bold text-white shadow-xl sm:text-sm">
          <div className="flex items-center gap-1.5 text-sky-300">
            <Users className="h-4 w-4" />
            <span className="font-mono tabular-nums">
              {citizenCount}/{cityStats.popCap}
            </span>
          </div>
          <span className="h-4 w-px bg-white/15" aria-hidden="true" />
          <div className="flex items-center gap-1.5 text-amber-300">
            <Coins className="h-4 w-4" />
            <span className="font-mono tabular-nums">{coins}</span>
            <span className="hidden text-[11px] font-medium text-emerald-300 sm:inline">
              (+{cityStats.incomePerTick})
            </span>
          </div>
          <span className="h-4 w-px bg-white/15" aria-hidden="true" />
          <div className="flex items-center gap-1.5 text-emerald-300">
            <Building2 className="h-4 w-4" />
            <span className="font-mono tabular-nums">{cityStats.buildingCount}</span>
          </div>
          {jailedCount > 0 && (
            <>
              <span className="h-4 w-px bg-white/15" aria-hidden="true" />
              <div className="flex items-center gap-1 text-rose-300" title={isAr ? 'في القفص' : 'In Cage'}>
                <Lock className="h-3.5 w-3.5" />
                <span className="font-mono tabular-nums">{jailedCount}</span>
              </div>
            </>
          )}
        </div>

        {/* Right: Lighting, Sound, Reset/Clear */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/20 bg-slate-950/88 p-1.5 text-white shadow-xl">
          {(
            [
              { id: 'day' as CityDayTime, Icon: Sun, titleAr: 'نهار', titleEn: 'Day' },
              { id: 'sunset' as CityDayTime, Icon: Sunset, titleAr: 'غروب', titleEn: 'Sunset' },
              { id: 'night' as CityDayTime, Icon: Moon, titleAr: 'ليل', titleEn: 'Night' },
            ] as const
          ).map(({ id, Icon, titleAr, titleEn }) => (
            <button
              key={id}
              type="button"
              onClick={() => setDayTime(id)}
              title={isAr ? titleAr : titleEn}
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl transition ${
                dayTime === id ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <Icon className="h-4 w-4" />
            </button>
          ))}

          <span className="mx-0.5 h-5 w-px bg-white/15" aria-hidden="true" />

          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? (isAr ? 'كتم الصوت' : 'Mute') : (isAr ? 'تشغيل الصوت' : 'Unmute')}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-slate-200 transition hover:bg-white/10"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-rose-400" />}
          </button>

          {confirmAction === 'starter' ? (
            <button
              type="button"
              onClick={handleResetStarter}
              className="cursor-pointer rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              {isAr ? 'تأكيد القرية' : 'Confirm'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmAction('starter')}
              title={isAr ? 'القرية الجاهزة' : 'Starter Village'}
              className="flex h-9 cursor-pointer items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{isAr ? 'قرية جاهزة' : 'Starter'}</span>
            </button>
          )}

          {confirmAction === 'clear' ? (
            <button
              type="button"
              onClick={handleClearCity}
              className="cursor-pointer rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-rose-400"
            >
              {isAr ? 'تأكيد المسح' : 'Clear!'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmAction('clear')}
              title={isAr ? 'مسح المدينة' : 'Clear City'}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-rose-300 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Floating Toast */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-30 -translate-x-1/2 rounded-xl border border-emerald-300/40 bg-slate-950/92 px-4 py-2 text-xs font-bold text-emerald-200 shadow-xl sm:text-sm">
          {toast}
        </div>
      )}

      {/* Floating House Editor Panel when a building is selected */}
      {selectedTile && selectedDef && (
        <div
          className={`fixed top-20 z-20 w-72 max-w-[calc(100vw-24px)] rounded-2xl border border-amber-400/40 bg-slate-950/94 p-4 text-white shadow-2xl ${
            isAr ? 'left-3 sm:left-4' : 'right-3 sm:right-4'
          }`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div>
              <p className="text-xs font-semibold text-amber-300">
                {isAr ? 'تعديل المبنى' : 'Customize Building'}
              </p>
              <h3 className="text-sm font-bold">
                {isAr ? selectedDef.labelAr : selectedDef.labelEn}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedKey(null)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-200 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {selectedDef.isHouse && (
            <>
              {/* Swap House Style */}
              <div className="mt-3">
                <p className="mb-1.5 text-[11px] font-semibold text-slate-300">
                  {isAr ? 'غيّر شكل البيت' : 'House Style'}
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {HOUSE_SWAP_TYPES.map((ht) => {
                    const hd = BUILDING_BY_TYPE[ht];
                    const active = selectedTile.type === ht;
                    return (
                      <button
                        key={ht}
                        type="button"
                        onClick={() => updateSelectedTile({ type: ht })}
                        className={`cursor-pointer rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                          active
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-white/8 text-slate-200 hover:bg-white/16'
                        }`}
                      >
                        {isAr ? hd.labelAr : hd.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color Swatches */}
              <div className="mt-3">
                <p className="mb-1.5 text-[11px] font-semibold text-slate-300">
                  {isAr ? 'غيّر لون البيت' : 'Paint Color'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {HOUSE_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => updateSelectedTile({ colorId: c.id })}
                      title={isAr ? c.labelAr : c.labelEn}
                      className={`h-7 w-7 cursor-pointer rounded-full border-2 transition hover:scale-110 ${
                        selectedTile.colorId === c.id
                          ? 'border-amber-300 ring-2 ring-amber-300/60 scale-110'
                          : 'border-white/30'
                      }`}
                      style={{ backgroundColor: c.swatchHex }}
                    />
                  ))}
                </div>
              </div>

              {/* Floors stepper */}
              <div className="mt-3 flex items-center justify-between rounded-xl bg-white/8 px-3 py-2">
                <span className="text-xs font-semibold text-slate-200">
                  {isAr ? 'عدد الطوابق' : 'Floors'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={selectedTile.floors <= 1}
                    onClick={() => updateSelectedTile({ floors: selectedTile.floors - 1 })}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white/12 text-white hover:bg-white/22 disabled:opacity-35"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-5 text-center font-mono text-sm font-bold text-amber-300">
                    {selectedTile.floors}
                  </span>
                  <button
                    type="button"
                    disabled={selectedTile.floors >= selectedDef.maxFloors}
                    onClick={() => updateSelectedTile({ floors: selectedTile.floors + 1 })}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white/12 text-white hover:bg-white/22 disabled:opacity-35"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Rotate, Add Person here, Demolish */}
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => updateSelectedTile({ rot: selectedTile.rot + 1 })}
              className="flex cursor-pointer flex-col items-center gap-1 rounded-xl bg-white/10 py-2 text-[11px] font-bold text-white transition hover:bg-white/20"
            >
              <RotateCw className="h-4 w-4 text-sky-300" />
              <span>{isAr ? 'تدوير' : 'Rotate'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!selectedKey) return;
                const [gx, gz] = parseTileKey(selectedKey);
                const [wx, wz] = gridToWorld(gx, gz);
                addCitizens(1, wx, wz + 1.9);
              }}
              className="flex cursor-pointer flex-col items-center gap-1 rounded-xl bg-sky-500/20 py-2 text-[11px] font-bold text-sky-200 transition hover:bg-sky-500/35"
            >
              <UserPlus className="h-4 w-4" />
              <span>{isAr ? '+ ساكن' : '+ Resident'}</span>
            </button>

            <button
              type="button"
              onClick={demolishSelectedTile}
              className="flex cursor-pointer flex-col items-center gap-1 rounded-xl bg-rose-500/20 py-2 text-[11px] font-bold text-rose-200 transition hover:bg-rose-500/35"
            >
              <Trash2 className="h-4 w-4" />
              <span>{isAr ? 'هدم' : 'Delete'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Citizen Control Panel: Name, Cage, & 10 Bloodless Cartoon Pranks */}
      {selectedCitizen && (
        <div
          className={`fixed top-20 z-20 max-h-[calc(100vh-190px)] w-80 max-w-[calc(100vw-24px)] overflow-y-auto rounded-2xl border border-sky-400/50 bg-slate-950/95 p-4 text-white shadow-2xl ${
            isAr ? 'left-3 sm:left-4' : 'right-3 sm:right-4'
          }`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div>
              <p className="text-[11px] font-semibold text-sky-300">
                {selectedCitizen.inCage
                  ? isAr
                    ? '🔒 محبوس داخل القفص'
                    : '🔒 Locked in Cage'
                  : isAr
                    ? 'التحكم في الشخص'
                    : 'Citizen Control'}
              </p>
              <h3 className="text-sm font-bold">
                {selectedCitizen.name || (isAr ? 'مواطن بدون اسم' : 'Unnamed Citizen')}
                {selectedCitizen.punishCount > 0 && (
                  <span className="ms-2 rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                    ×{selectedCitizen.punishCount}
                  </span>
                )}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedCitizenId(null)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-200 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Name input */}
          <div className="mt-3">
            <label className="mb-1 block text-[11px] font-semibold text-slate-300">
              {isAr ? 'سمِّ هذا الشخص' : 'Name this guy'}
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                maxLength={20}
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveCitizenName();
                }}
                placeholder={isAr ? 'اكتب اسماً...' : 'Type a name...'}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white placeholder:text-slate-400 focus:border-amber-300 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveCitizenName}
                className="cursor-pointer rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
              >
                {isAr ? 'حفظ' : 'Save'}
              </button>
            </div>
          </div>

          {/* First-Person Control + Slap to Sun */}
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleEnterFirstPerson}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-500 py-2.5 text-[11px] font-black text-slate-950 transition hover:bg-sky-400"
            >
              <Eye className="h-4 w-4" />
              <span>{isAr ? 'التحكم به' : 'Control Him'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSlapToSun()}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-rose-600 py-2.5 text-[11px] font-black text-white transition hover:brightness-110"
            >
              <span>👋 {isAr ? 'كف للشمس!' : 'Slap to Sun!'}</span>
            </button>
          </div>

          {/* Cage / Release toggle */}
          <button
            type="button"
            onClick={handleToggleCitizenCage}
            className={`mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${
              selectedCitizen.inCage
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'bg-rose-600 text-white hover:bg-rose-500'
            }`}
          >
            {selectedCitizen.inCage ? (
              <>
                <Unlock className="h-4 w-4" />
                <span>{isAr ? 'أخرجه من القفص' : 'Release from Cage'}</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                <span>{isAr ? 'ضعه في القفص!' : 'Put in the Cage!'}</span>
              </>
            )}
          </button>

          {/* 10 Bloodless Cartoon Punishments / Pranks */}
          <div className="mt-3.5">
            <div className="mb-2 flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isAr ? '10 عقوبات كرتونية (بدون دم)' : '10 Cartoon Pranks (No Blood)'}</span>
              </p>
              <button
                type="button"
                onClick={() => {
                  const pick = PRANK_DEFS[Math.floor(Math.random() * PRANK_DEFS.length)];
                  handleTriggerPrank(pick.id);
                }}
                className="flex cursor-pointer items-center gap-1 rounded-lg bg-white/12 px-2 py-1 text-[10px] font-bold text-white hover:bg-white/22"
              >
                <Shuffle className="h-3 w-3" />
                <span>{isAr ? 'عشوائي' : 'Random'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {PRANK_DEFS.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleTriggerPrank(p.id)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/8 px-2.5 py-2 text-start text-[11px] font-bold text-white transition hover:border-white/30 hover:bg-white/16 active:scale-[0.97]"
                >
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-black text-slate-950"
                    style={{ backgroundColor: p.accentHex }}
                  >
                    {idx + 1}
                  </span>
                  <span className="truncate">{isAr ? p.labelAr : p.labelEn}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* First-Person Citizen Control Overlay & 2-Floor House Actions */}
      {fpCitizenId && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex flex-col items-center gap-2 px-4">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-sky-400/50 bg-slate-950/92 px-4 py-2.5 text-xs font-bold text-white shadow-2xl">
            <span className="inline-flex items-center gap-1.5 text-sky-300">
              <Eye className="h-4 w-4" />
              <span>
                {inHouse
                  ? isAr
                    ? `داخل البيت — الدور ${houseFloor === 1 ? 'الأول' : 'الثاني'}`
                    : `Inside House — Floor ${houseFloor}`
                  : isAr
                    ? 'منظور الشخص الأول'
                    : 'First-Person View'}
              </span>
            </span>

            {!inHouse && nearHouse && (
              <button
                type="button"
                onClick={() => sceneBridgeRef.current?.enterNearestHouse()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-slate-950 hover:bg-amber-300"
              >
                <Home className="h-4 w-4" />
                <span>{isAr ? 'دخول البيت (E)' : 'Enter House (E)'}</span>
              </button>
            )}

            {inHouse && (
              <>
                <button
                  type="button"
                  onClick={() => sceneBridgeRef.current?.toggleHouseFloor()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-500 px-3 py-1.5 text-white hover:bg-indigo-400"
                >
                  <Layers className="h-4 w-4" />
                  <span>
                    {houseFloor === 1
                      ? isAr
                        ? 'اطلع الدور الثاني (F)'
                        : 'Go Upstairs (F)'
                      : isAr
                        ? 'انزل الدور الأول (F)'
                        : 'Go Downstairs (F)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => sceneBridgeRef.current?.exitHouse()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-slate-950 hover:bg-emerald-400"
                >
                  <DoorOpen className="h-4 w-4" />
                  <span>{isAr ? 'خروج من البيت (E)' : 'Exit House (E)'}</span>
                </button>
              </>
            )}

            {!inHouse && nearCitizenName && (
              <button
                type="button"
                onClick={() => sceneBridgeRef.current?.slapNearestInFp()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-rose-600 px-3 py-1.5 text-white hover:brightness-110"
              >
                <span>
                  👋 {isAr ? `كف لـ ${nearCitizenName} (F)` : `Slap ${nearCitizenName} (F)`}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExitFirstPerson}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-slate-200 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
              <span>{isAr ? 'خروج (Esc)' : 'Exit (Esc)'}</span>
            </button>
          </div>
          <p className="rounded-lg bg-slate-950/75 px-3 py-1 text-[11px] font-semibold text-slate-300">
            {isAr ? 'WASD للحركة · اسحب الفأرة أو Q/أسهم للالتفات' : 'WASD Move · Drag mouse or Q/Arrows to look'}
          </p>
        </div>
      )}

      {/* Bottom Dock: Tools + Palette + Quick Citizens & Zoom */}
      <div className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 p-2.5 sm:p-3.5 ${fpCitizenId ? 'hidden' : ''}`}>
        {/* Paint swatch strip when building a house */}
        {tool === 'build' && activeBuildDef.isHouse && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/88 px-3 py-1.5 shadow-lg">
            <span className="text-[11px] font-semibold text-slate-300">
              {isAr ? 'اللون:' : 'Color:'}
            </span>
            {HOUSE_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setBuildColor(c.id)}
                title={isAr ? c.labelAr : c.labelEn}
                className={`h-5 w-5 cursor-pointer rounded-full border-2 transition hover:scale-110 ${
                  buildColor === c.id ? 'border-amber-300 scale-110' : 'border-white/30'
                }`}
                style={{ backgroundColor: c.swatchHex }}
              />
            ))}
          </div>
        )}

        <div className="pointer-events-auto flex w-full max-w-5xl flex-col gap-2 rounded-2xl border border-white/20 bg-slate-950/92 p-2 text-white shadow-2xl sm:flex-row sm:items-center sm:justify-between sm:p-2.5">
          {/* Tool Mode Buttons */}
          <div className="flex shrink-0 items-center gap-1">
            {(
              [
                { id: 'select' as ToolMode, Icon: MousePointer2, labelAr: 'تعديل', labelEn: 'Edit', tone: 'bg-amber-400 text-slate-950' },
                { id: 'build' as ToolMode, Icon: Hammer, labelAr: 'بناء', labelEn: 'Build', tone: 'bg-emerald-500 text-slate-950' },
                { id: 'citizen' as ToolMode, Icon: UserPlus, labelAr: 'شخص', labelEn: 'Person', tone: 'bg-sky-400 text-slate-950' },
                { id: 'erase' as ToolMode, Icon: Eraser, labelAr: 'هدم', labelEn: 'Erase', tone: 'bg-rose-500 text-white' },
              ] as const
            ).map(({ id, Icon, labelAr, labelEn, tone }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTool(id);
                  if (id !== 'select') setSelectedKey(null);
                }}
                className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                  tool === id ? tone : 'bg-white/8 text-slate-200 hover:bg-white/15'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{isAr ? labelAr : labelEn}</span>
              </button>
            ))}
          </div>

          {/* Scrollable Building Palette */}
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
            {BUILDING_DEFS.map((b) => {
              const selected = tool === 'build' && activeBuildType === b.type;
              return (
                <button
                  key={b.type}
                  type="button"
                  onClick={() => {
                    setTool('build');
                    setActiveBuildType(b.type);
                    setSelectedKey(null);
                  }}
                  className={`flex shrink-0 cursor-pointer flex-col items-start rounded-xl border px-2.5 py-1.5 text-start transition ${
                    selected
                      ? 'border-emerald-300 bg-emerald-500/25 text-white'
                      : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/12'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: b.accentHex }}
                    />
                    <span className="text-[11px] font-bold whitespace-nowrap">
                      {isAr ? b.labelAr : b.labelEn}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-amber-300">{b.cost}c</span>
                </button>
              );
            })}
          </div>

          {/* Quick +5 Citizens, Rotate, Orbit Toggle, Zoom */}
          <div className="flex shrink-0 items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => addCitizens(5)}
              className="flex cursor-pointer items-center gap-1 rounded-xl bg-sky-500 px-2.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-400"
              title={isAr ? 'أضف 5 أشخاص فوراً' : 'Add 5 citizens'}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>+5</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setBuildRot((r) => (r + 1) % 4);
                if (soundEnabledRef.current) citySound.edit();
              }}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-slate-200 transition hover:bg-white/20"
              title={isAr ? 'تدوير المبنى (R)' : 'Rotate (R)'}
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setOrbitDragMode((o) => !o)}
              className={`flex h-8 cursor-pointer items-center rounded-xl px-2 text-[11px] font-bold transition ${
                orbitDragMode
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
              title={isAr ? 'وضع تدوير الكاميرا بالماوس' : 'Drag to Orbit'}
            >
              {isAr ? 'تدوير' : 'Orbit'}
            </button>

            <button
              type="button"
              onClick={() => sceneBridgeRef.current?.adjustZoom(-6)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-slate-200 transition hover:bg-white/20"
              title={isAr ? 'تقريب' : 'Zoom In'}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => sceneBridgeRef.current?.adjustZoom(6)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-slate-200 transition hover:bg-white/20"
              title={isAr ? 'إبعاد' : 'Zoom Out'}
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
