import * as THREE from 'three';

export type ShooterMapId =
  | 'city_plaza'
  | 'desert_canyon'
  | 'cyber_neon'
  | 'forest_fortress'
  | 'ice_citadel';

export interface ShooterMapTheme {
  id: ShooterMapId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  badgeClass: string;
  previewGradient: string;
  skyHex: number;
  fogHex: number;
  fogNear: number;
  fogFar: number;
  sunHex: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  exposure: number;
  groundTint: number;
  outerTint: number;
  roadHex: number;
  plazaHex: number;
  accentHex: number;
  jumpPadHex: number;
  dustHex: number;
  buildingPalette: number[];
  isNight: boolean;
}

export const SHOOTER_MAPS: ShooterMapTheme[] = [
  {
    id: 'city_plaza',
    nameAr: 'ساحة المدينة المتعرّجة',
    nameEn: 'Angled City Plaza',
    descAr: 'مدينة بزاوية ومبانٍ مائلة، طرق تؤدي لساحة المدينة والنافورة مع جمب باد!',
    descEn: 'Non-square angled city, winding roads leading to the central plaza & jump pads!',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
    previewGradient: 'from-sky-500 via-slate-600 to-amber-400',
    skyHex: 0x87b8e6,
    fogHex: 0xaac4de,
    fogNear: 56,
    fogFar: 255,
    sunHex: 0xfff3dc,
    sunIntensity: 2.05,
    hemiSky: 0xbfdcf7,
    hemiGround: 0x4b5563,
    hemiIntensity: 0.96,
    exposure: 1.06,
    groundTint: 0x9aa4b0,
    outerTint: 0x7c8a96,
    roadHex: 0x3b424c,
    plazaHex: 0xd4cab8,
    accentHex: 0x38bdf8,
    jumpPadHex: 0x22d3ee,
    dustHex: 0xffffff,
    buildingPalette: [0xd9d2c5, 0xc9b9a6, 0xa8b5c2, 0xe2d9c8, 0xb8a391],
    isNight: false,
  },
  {
    id: 'desert_canyon',
    nameAr: 'وادي الصحراء والكثبان',
    nameEn: 'Desert Canyon',
    descAr: 'تضاريس صحراوية مفتوحة، مبانٍ رملية مائلة وطريق إلى ساحة الواحة مع جمب باد.',
    descEn: 'Sun-drenched desert ridges, angled sandstone ruins, oasis plaza & jump pads.',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    previewGradient: 'from-amber-400 via-orange-600 to-stone-700',
    skyHex: 0xd4ab7a,
    fogHex: 0xc8a178,
    fogNear: 52,
    fogFar: 245,
    sunHex: 0xffe0b2,
    sunIntensity: 2.15,
    hemiSky: 0xffe2be,
    hemiGround: 0x7a5436,
    hemiIntensity: 0.88,
    exposure: 1.05,
    groundTint: 0xd6ba98,
    outerTint: 0xb99672,
    roadHex: 0x9b7a58,
    plazaHex: 0xe6d3b3,
    accentHex: 0xf59e0b,
    jumpPadHex: 0xfbbf24,
    dustHex: 0xffe8c2,
    buildingPalette: [0xcfa67b, 0xb88b62, 0x9e7855, 0xd9b890, 0xa9825c],
    isNight: false,
  },
  {
    id: 'cyber_neon',
    nameAr: 'مدينة النيون المستقبلية',
    nameEn: 'Cyber Neon City',
    descAr: 'أجواء ليلية مستقبلية مع أبراج مائلة وأضواء نيون وجسور قفز فائقة!',
    descEn: 'Sleek futuristic night city, angled neon towers & high-boost jump pads.',
    badgeClass: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/40',
    previewGradient: 'from-indigo-950 via-fuchsia-700 to-cyan-400',
    skyHex: 0x0b1024,
    fogHex: 0x151936,
    fogNear: 46,
    fogFar: 210,
    sunHex: 0x7dd3fc,
    sunIntensity: 1.35,
    hemiSky: 0x818cf8,
    hemiGround: 0x3b0764,
    hemiIntensity: 0.85,
    exposure: 1.15,
    groundTint: 0x262c42,
    outerTint: 0x16192c,
    roadHex: 0x111524,
    plazaHex: 0x1f2544,
    accentHex: 0xe879f9,
    jumpPadHex: 0x00f5ff,
    dustHex: 0x67e8f9,
    buildingPalette: [0x1e2438, 0x262d47, 0x1a1e33, 0x2c294f, 0x212f45],
    isNight: true,
  },
  {
    id: 'forest_fortress',
    nameAr: 'قلعة الغابة الجبلية',
    nameEn: 'Forest Fortress',
    descAr: 'غابات صنوبر خضراء، طرق حجرية مائلة تقود لساحة القلعة ومرتفعات القفز.',
    descEn: 'Lush pine forest, angled stone fortress courtyard & winding citadel trails.',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    previewGradient: 'from-emerald-700 via-green-600 to-stone-500',
    skyHex: 0x7eb69b,
    fogHex: 0x86ad99,
    fogNear: 50,
    fogFar: 230,
    sunHex: 0xfff7dc,
    sunIntensity: 1.95,
    hemiSky: 0xbef2d0,
    hemiGround: 0x2f4b2f,
    hemiIntensity: 0.92,
    exposure: 1.03,
    groundTint: 0x5c7f4c,
    outerTint: 0x3f6137,
    roadHex: 0x7c6e58,
    plazaHex: 0xbcb7a8,
    accentHex: 0x34d399,
    jumpPadHex: 0x4ade80,
    dustHex: 0xd9f99d,
    buildingPalette: [0x8b867b, 0x78716c, 0x9b9588, 0x6d6a61, 0xa8a29e],
    isNight: false,
  },
  {
    id: 'ice_citadel',
    nameAr: 'القلعة الجليدية',
    nameEn: 'Ice Citadel',
    descAr: 'أرض متجمدة وأبراج جليدية بزاوية وساحة كريستال لامعة مع منصات قفز عالية.',
    descEn: 'Frozen peaks, angled glacier walls, sparkling ice plaza & super jump pads.',
    badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-300/40',
    previewGradient: 'from-cyan-200 via-sky-500 to-blue-900',
    skyHex: 0xaad8f0,
    fogHex: 0xc2e2f2,
    fogNear: 58,
    fogFar: 255,
    sunHex: 0xf0f9ff,
    sunIntensity: 2.1,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x5b8fb9,
    hemiIntensity: 1.08,
    exposure: 1.02,
    groundTint: 0xdbeafe,
    outerTint: 0xbad9ef,
    roadHex: 0x6b9cc4,
    plazaHex: 0xeff8ff,
    accentHex: 0x38bdf8,
    jumpPadHex: 0x38bdf8,
    dustHex: 0xffffff,
    buildingPalette: [0xcce7f7, 0xa8d1ec, 0x94c2e3, 0xd8edf9, 0x86b6db],
    isNight: false,
  },
];

export const SHOOTER_MAP_BY_ID: Record<ShooterMapId, ShooterMapTheme> = Object.fromEntries(
  SHOOTER_MAPS.map((m) => [m.id, m])
) as Record<ShooterMapId, ShooterMapTheme>;

const SHOOTER_MAP_KEY = 'saha_alasila_shooter_map_v1';

export function loadShooterMap(): ShooterMapId {
  try {
    const raw = localStorage.getItem(SHOOTER_MAP_KEY);
    if (raw && raw in SHOOTER_MAP_BY_ID) return raw as ShooterMapId;
  } catch {
    // ignore storage errors
  }
  return 'city_plaza';
}

export function saveShooterMap(id: ShooterMapId): void {
  try {
    localStorage.setItem(SHOOTER_MAP_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export interface BuiltJumpPad {
  group: THREE.Group;
  ring: THREE.Mesh;
  chevron: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  radius: number;
  boost: number;
  cooldown: number;
}

/** Builds a glowing animated jump pad that launches players high into the air */
export function buildJumpPadMesh(colorHex: number): {
  group: THREE.Group;
  ring: THREE.Mesh;
  chevron: THREE.Mesh;
} {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 2.05, 0.24, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.8 })
  );
  base.position.y = 0.12;
  base.receiveShadow = true;

  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(1.32, 1.45, 0.26, 8),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.82 })
  );
  core.position.y = 0.14;

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.48, 0.09, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.3;

  const chevron = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.07, 8, 18),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 })
  );
  chevron.rotation.x = Math.PI / 2;
  chevron.position.y = 0.85;

  group.add(base, core, ring, chevron);
  return { group, ring, chevron };
}
