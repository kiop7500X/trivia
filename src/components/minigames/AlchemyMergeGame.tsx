import { useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import type { Language } from '../../types';
import { playClickSound, playCorrectSound } from '../../utils/sound';

interface AlchemyMergeGameProps {
  lang: Language;
  soundEnabled: boolean;
  onFinish: (discoveredCount: number) => { isNewBest: boolean };
}

interface ElementDef {
  id: string;
  ar: string;
  en: string;
  icon: string;
  isCustom?: boolean;
}

const CORE_ELEMENTS: Record<string, ElementDef> = {
  water: { id: 'water', ar: 'ماء', en: 'Water', icon: '💧' },
  fire: { id: 'fire', ar: 'نار', en: 'Fire', icon: '🔥' },
  earth: { id: 'earth', ar: 'أرض', en: 'Earth', icon: '🌍' },
  air: { id: 'air', ar: 'هواء', en: 'Air', icon: '💨' },
  lake: { id: 'lake', ar: 'بحيرة', en: 'Lake', icon: '🏞️' },
  ocean: { id: 'ocean', ar: 'محيط', en: 'Ocean', icon: '🌊' },
  steam: { id: 'steam', ar: 'بخار', en: 'Steam', icon: '♨️' },
  mud: { id: 'mud', ar: 'طين', en: 'Mud', icon: '🟫' },
  lava: { id: 'lava', ar: 'حمم', en: 'Lava', icon: '🌋' },
  dust: { id: 'dust', ar: 'غبار', en: 'Dust', icon: '🌫️' },
  cloud: { id: 'cloud', ar: 'سحابة', en: 'Cloud', icon: '☁️' },
  rain: { id: 'rain', ar: 'مطر', en: 'Rain', icon: '🌧️' },
  wind: { id: 'wind', ar: 'رياح', en: 'Wind', icon: '🌬️' },
  stone: { id: 'stone', ar: 'حجر', en: 'Stone', icon: '🪨' },
  sand: { id: 'sand', ar: 'رمل', en: 'Sand', icon: '🏖️' },
  glass: { id: 'glass', ar: 'زجاج', en: 'Glass', icon: '🪟' },
  brick: { id: 'brick', ar: 'طوب', en: 'Brick', icon: '🧱' },
  wall: { id: 'wall', ar: 'جدار', en: 'Wall', icon: '🧱' },
  house: { id: 'house', ar: 'منزل', en: 'House', icon: '🏠' },
  village: { id: 'village', ar: 'قرية', en: 'Village', icon: '🏘️' },
  city: { id: 'city', ar: 'مدينة', en: 'City', icon: '🏙️' },
  castle: { id: 'castle', ar: 'قلعة', en: 'Castle', icon: '🏰' },
  plant: { id: 'plant', ar: 'نبتة', en: 'Plant', icon: '🌱' },
  flower: { id: 'flower', ar: 'زهرة', en: 'Flower', icon: '🌸' },
  tree: { id: 'tree', ar: 'شجرة', en: 'Tree', icon: '🌳' },
  forest: { id: 'forest', ar: 'غابة', en: 'Forest', icon: '🌲' },
  ash: { id: 'ash', ar: 'رماد', en: 'Ash', icon: '🩶' },
  coal: { id: 'coal', ar: 'فحم', en: 'Coal', icon: '⚫' },
  diamond: { id: 'diamond', ar: 'ألماس', en: 'Diamond', icon: '💎' },
  storm: { id: 'storm', ar: 'عاصفة', en: 'Storm', icon: '⛈️' },
  tornado: { id: 'tornado', ar: 'إعصار', en: 'Tornado', icon: '🌪️' },
  lightning: { id: 'lightning', ar: 'برق', en: 'Lightning', icon: '⚡' },
  energy: { id: 'energy', ar: 'طاقة', en: 'Energy', icon: '✨' },
  obsidian: { id: 'obsidian', ar: 'سبج', en: 'Obsidian', icon: '⬛' },
  mountain: { id: 'mountain', ar: 'جبل', en: 'Mountain', icon: '⛰️' },
  volcano: { id: 'volcano', ar: 'بركان', en: 'Volcano', icon: '🌋' },
  desert: { id: 'desert', ar: 'صحراء', en: 'Desert', icon: '🏜️' },
  island: { id: 'island', ar: 'جزيرة', en: 'Island', icon: '🏝️' },
  wave: { id: 'wave', ar: 'موجة', en: 'Wave', icon: '🌊' },
  salt: { id: 'salt', ar: 'ملح', en: 'Salt', icon: '🧂' },
  snow: { id: 'snow', ar: 'ثلج', en: 'Snow', icon: '❄️' },
  ice: { id: 'ice', ar: 'جليد', en: 'Ice', icon: '🧊' },
  metal: { id: 'metal', ar: 'معدن', en: 'Metal', icon: '⚙️' },
  gold: { id: 'gold', ar: 'ذهب', en: 'Gold', icon: '🥇' },
  sword: { id: 'sword', ar: 'سيف', en: 'Sword', icon: '⚔️' },
  sun: { id: 'sun', ar: 'شمس', en: 'Sun', icon: '☀️' },
  star: { id: 'star', ar: 'نجم', en: 'Star', icon: '⭐' },
  rainbow: { id: 'rainbow', ar: 'قوس قزح', en: 'Rainbow', icon: '🌈' },
  smoke: { id: 'smoke', ar: 'دخان', en: 'Smoke', icon: '💨' },
  swamp: { id: 'swamp', ar: 'مستنقع', en: 'Swamp', icon: '🐊' },
};

const RECIPES: Array<[string, string, string]> = [
  ['water', 'water', 'lake'],
  ['lake', 'lake', 'ocean'],
  ['lake', 'water', 'ocean'],
  ['water', 'fire', 'steam'],
  ['water', 'earth', 'mud'],
  ['fire', 'earth', 'lava'],
  ['earth', 'air', 'dust'],
  ['steam', 'air', 'cloud'],
  ['water', 'air', 'rain'],
  ['cloud', 'water', 'rain'],
  ['air', 'air', 'wind'],
  ['wind', 'wind', 'tornado'],
  ['lava', 'water', 'obsidian'],
  ['lava', 'air', 'stone'],
  ['lava', 'earth', 'volcano'],
  ['mountain', 'fire', 'volcano'],
  ['mountain', 'lava', 'volcano'],
  ['stone', 'wind', 'sand'],
  ['stone', 'air', 'sand'],
  ['sand', 'sand', 'desert'],
  ['sand', 'fire', 'glass'],
  ['sand', 'water', 'mud'],
  ['mud', 'fire', 'brick'],
  ['mud', 'plant', 'swamp'],
  ['mud', 'lake', 'swamp'],
  ['brick', 'brick', 'wall'],
  ['wall', 'wall', 'house'],
  ['house', 'house', 'village'],
  ['village', 'village', 'city'],
  ['wall', 'metal', 'castle'],
  ['house', 'stone', 'castle'],
  ['earth', 'rain', 'plant'],
  ['plant', 'sun', 'flower'],
  ['plant', 'rain', 'flower'],
  ['plant', 'earth', 'tree'],
  ['plant', 'water', 'tree'],
  ['tree', 'tree', 'forest'],
  ['tree', 'fire', 'ash'],
  ['plant', 'fire', 'ash'],
  ['ash', 'fire', 'coal'],
  ['ash', 'earth', 'coal'],
  ['coal', 'stone', 'diamond'],
  ['coal', 'fire', 'diamond'],
  ['coal', 'lava', 'diamond'],
  ['fire', 'air', 'smoke'],
  ['smoke', 'air', 'cloud'],
  ['cloud', 'fire', 'lightning'],
  ['cloud', 'wind', 'storm'],
  ['rain', 'wind', 'storm'],
  ['storm', 'wind', 'tornado'],
  ['lightning', 'fire', 'energy'],
  ['lightning', 'air', 'energy'],
  ['earth', 'earth', 'mountain'],
  ['ocean', 'earth', 'island'],
  ['lake', 'earth', 'island'],
  ['ocean', 'wind', 'wave'],
  ['water', 'wind', 'wave'],
  ['ocean', 'sun', 'salt'],
  ['ocean', 'fire', 'salt'],
  ['mountain', 'rain', 'snow'],
  ['mountain', 'cloud', 'snow'],
  ['snow', 'snow', 'ice'],
  ['water', 'snow', 'ice'],
  ['ice', 'fire', 'water'],
  ['snow', 'fire', 'water'],
  ['stone', 'fire', 'metal'],
  ['metal', 'sun', 'gold'],
  ['metal', 'energy', 'gold'],
  ['metal', 'fire', 'sword'],
  ['metal', 'stone', 'sword'],
  ['fire', 'fire', 'sun'],
  ['sun', 'fire', 'star'],
  ['sun', 'air', 'star'],
  ['sun', 'rain', 'rainbow'],
  ['sun', 'cloud', 'rainbow'],
  ['sun', 'water', 'steam'],
];

const ADJECTIVES_AR: Record<string, string> = {
  water: 'مائي',
  fire: 'ناري',
  earth: 'ترابي',
  air: 'هوائي',
  lake: 'بحيراتي',
  ocean: 'بحري',
  steam: 'بخاري',
  mud: 'طيني',
  lava: 'بركاني',
  dust: 'مغبر',
  cloud: 'غائم',
  rain: 'ممطر',
  wind: 'عاصف',
  stone: 'حجري',
  sand: 'رملي',
  glass: 'زجاجي',
  brick: 'طوبي',
  wall: 'محصن',
  house: 'منزلي',
  village: 'ريفي',
  city: 'حضري',
  castle: 'ملكي',
  plant: 'نباتي',
  flower: 'مزهر',
  tree: 'خشبي',
  forest: 'غابي',
  ash: 'رمادي',
  coal: 'فحمي',
  diamond: 'ألماسي',
  storm: 'عاصفي',
  tornado: 'إعصاري',
  lightning: 'كهربائي',
  energy: 'مشحون',
  obsidian: 'أسود',
  mountain: 'جبلي',
  volcano: 'ملتهب',
  desert: 'صحراوي',
  island: 'معزول',
  wave: 'متموج',
  salt: 'مالح',
  snow: 'مثلج',
  ice: 'جليدي',
  metal: 'معدني',
  gold: 'ذهبي',
  sword: 'حاد',
  sun: 'شمسي',
  star: 'نجمي',
  rainbow: 'ملوّن',
  smoke: 'مدخّن',
  swamp: 'مستنقعي',
};

const STORAGE_DISCOVERED_KEY = 'saha_alasila_merge_discovered_v1';
const STORAGE_CUSTOM_KEY = 'saha_alasila_merge_custom_v1';
const STARTERS = ['water', 'fire', 'earth', 'air'];
const CORE_TOTAL = Object.keys(CORE_ELEMENTS).length;

function loadDiscovered(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_DISCOVERED_KEY);
    if (!raw) return [...STARTERS];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length >= 4) return parsed;
    return [...STARTERS];
  } catch {
    return [...STARTERS];
  }
}

function loadCustomElements(): Record<string, ElementDef> {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed;
    return {};
  } catch {
    return {};
  }
}

function findCoreRecipe(a: string, b: string): string | null {
  for (const [x, y, out] of RECIPES) {
    if ((x === a && y === b) || (x === b && y === a)) {
      return out;
    }
  }
  return null;
}

function resolveAnyMerge(
  a: string,
  b: string,
  allElements: Record<string, ElementDef>
): { def: ElementDef; isCustomNew: boolean } {
  // 1. Check handcrafted recipes first
  const recipeOut = findCoreRecipe(a, b);
  if (recipeOut && CORE_ELEMENTS[recipeOut]) {
    return { def: CORE_ELEMENTS[recipeOut], isCustomNew: false };
  }

  // 2. Merging the exact same element with no special recipe returns itself
  //    so the UI shows it as "هذا العنصر موجود من قبل" without duplicating!
  if (a === b) {
    return { def: allElements[a], isCustomNew: false };
  }

  // 3. Deterministic universal fusion so EVERY pair can be merged!
  const [k1, k2] = [a, b].sort();
  const customId = `custom:${k1}+${k2}`;
  if (allElements[customId]) {
    return { def: allElements[customId], isCustomNew: false };
  }

  const elA = allElements[k1];
  const elB = allElements[k2];
  const adjAr = ADJECTIVES_AR[elB.id] ?? `بـ${elB.ar.split(' ')[0]}`;
  const baseAr = elA.ar.split(' ')[0];
  const baseEn = elA.en.split(' ').slice(-1)[0];
  const modEn = elB.en.split(' ')[0];

  const customDef: ElementDef = {
    id: customId,
    ar: `${baseAr} ${adjAr}`,
    en: `${modEn} ${baseEn}`,
    icon: elA.icon,
    isCustom: true,
  };
  return { def: customDef, isCustomNew: true };
}

export function AlchemyMergeGame({ lang, soundEnabled, onFinish }: AlchemyMergeGameProps) {
  const isAr = lang === 'ar';
  const [discovered, setDiscovered] = useState<string[]>(() => loadDiscovered());
  const [customElements, setCustomElements] = useState<Record<string, ElementDef>>(() =>
    loadCustomElements()
  );
  const [slotA, setSlotA] = useState<string | null>(null);
  const [slotB, setSlotB] = useState<string | null>(null);
  const [resultEl, setResultEl] = useState<ElementDef | null>(null);
  const [resultTone, setResultTone] = useState<'new' | 'known' | null>(null);

  const allElements: Record<string, ElementDef> = {
    ...CORE_ELEMENTS,
    ...customElements,
  };

  const persistDiscovered = (next: string[]) => {
    try {
      localStorage.setItem(STORAGE_DISCOVERED_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota
    }
  };

  const persistCustom = (next: Record<string, ElementDef>) => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota
    }
  };

  const combine = (a: string, b: string) => {
    const { def, isCustomNew } = resolveAnyMerge(a, b, allElements);
    setResultEl(def);

    const alreadyExists = discovered.includes(def.id);
    if (alreadyExists) {
      // Do NOT add a duplicate — just show the result and notify it already exists!
      if (soundEnabled) playClickSound();
      setResultTone('known');
      return;
    }

    if (isCustomNew) {
      const nextCustom = { ...customElements, [def.id]: def };
      setCustomElements(nextCustom);
      persistCustom(nextCustom);
    }

    const nextDiscovered = [...discovered, def.id];
    setDiscovered(nextDiscovered);
    persistDiscovered(nextDiscovered);
    onFinish(nextDiscovered.length);
    if (soundEnabled) playCorrectSound();
    setResultTone('new');
  };

  const handleSelectElement = (id: string) => {
    if (soundEnabled) playClickSound();
    if (!slotA) {
      setSlotA(id);
      setResultEl(null);
      setResultTone(null);
      return;
    }
    if (!slotB) {
      setSlotB(id);
      combine(slotA, id);
      return;
    }
    // Start a fresh pair immediately
    setSlotA(id);
    setSlotB(null);
    setResultEl(null);
    setResultTone(null);
  };

  const handleResetProgress = () => {
    if (soundEnabled) playClickSound();
    setDiscovered([...STARTERS]);
    setCustomElements({});
    persistDiscovered([...STARTERS]);
    persistCustom({});
    setSlotA(null);
    setSlotB(null);
    setResultEl(null);
    setResultTone(null);
  };

  const clearSlots = () => {
    setSlotA(null);
    setSlotB(null);
    setResultEl(null);
    setResultTone(null);
  };

  const coreFoundCount = discovered.filter((id) => Boolean(CORE_ELEMENTS[id])).length;
  const aDef = slotA ? allElements[slotA] : null;
  const bDef = slotB ? allElements[slotB] : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-4 font-medium">
          <span className="inline-flex items-center gap-2 tabular-nums">
            <Sparkles className="h-4 w-4 text-amber-500" aria-hidden="true" />
            {isAr
              ? `مجموع العناصر: ${discovered.length}`
              : `Total Elements: ${discovered.length}`}
          </span>
          <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {isAr
              ? `الأساسية: ${coreFoundCount} / ${CORE_TOTAL}`
              : `Core: ${coreFoundCount} / ${CORE_TOTAL}`}
          </span>
        </div>
        <button
          type="button"
          onClick={handleResetProgress}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/6 dark:text-slate-200 dark:hover:bg-white/12 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isAr ? 'إعادة البدء' : 'Reset'}</span>
        </button>
      </div>

      {/* Merge Bench: Slot 1 + Slot 2 = Result */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-center dark:border-white/10 dark:bg-[#151921]">
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={clearSlots}
            className="flex h-24 w-28 flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-2 text-slate-700 transition-colors hover:border-amber-500 dark:border-white/15 dark:bg-[#1E2430] dark:text-slate-200 sm:w-32 cursor-pointer"
          >
            {aDef ? (
              <>
                <span className="text-3xl" aria-hidden="true">{aDef.icon}</span>
                <span className="mt-1 line-clamp-1 text-xs font-bold">{isAr ? aDef.ar : aDef.en}</span>
              </>
            ) : (
              <span className="text-xs text-slate-400">{isAr ? 'عنصر 1' : 'Slot 1'}</span>
            )}
          </button>

          <span className="font-mono text-3xl font-bold text-amber-500">+</span>

          <button
            type="button"
            onClick={clearSlots}
            className="flex h-24 w-28 flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-2 text-slate-700 transition-colors hover:border-amber-500 dark:border-white/15 dark:bg-[#1E2430] dark:text-slate-200 sm:w-32 cursor-pointer"
          >
            {bDef ? (
              <>
                <span className="text-3xl" aria-hidden="true">{bDef.icon}</span>
                <span className="mt-1 line-clamp-1 text-xs font-bold">{isAr ? bDef.ar : bDef.en}</span>
              </>
            ) : (
              <span className="text-xs text-slate-400">{isAr ? 'عنصر 2' : 'Slot 2'}</span>
            )}
          </button>

          <span className="font-mono text-3xl font-bold text-slate-400">=</span>

          <div
            className={`flex h-24 w-32 flex-col items-center justify-center rounded-xl border-2 px-2 ${
              resultTone === 'new'
                ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : resultTone === 'known'
                  ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  : 'border-dashed border-slate-200 bg-slate-50 text-slate-400 dark:border-white/10 dark:bg-[#1E2430]/60'
            }`}
          >
            {resultEl ? (
              <>
                <span className="text-3xl" aria-hidden="true">{resultEl.icon}</span>
                <span className="mt-1 line-clamp-1 text-xs font-bold">
                  {isAr ? resultEl.ar : resultEl.en}
                </span>
              </>
            ) : (
              <span className="text-xs">{isAr ? 'النتيجة' : 'Result'}</span>
            )}
          </div>
        </div>

        <p className="mt-4 min-h-[24px] text-sm font-semibold">
          {resultEl && resultTone === 'new' && (
            <span className="text-emerald-600 dark:text-emerald-400">
              {isAr
                ? `عنصر جديد! طلع لك: ${resultEl.icon} ${resultEl.ar}`
                : `New element! You created: ${resultEl.icon} ${resultEl.en}`}
            </span>
          )}
          {resultEl && resultTone === 'known' && (
            <span className="text-amber-600 dark:text-amber-400">
              {isAr
                ? `طلع لك: ${resultEl.icon} ${resultEl.ar} — هذا العنصر موجود من قبل`
                : `Result: ${resultEl.icon} ${resultEl.en} — you already have this element`}
            </span>
          )}
          {!resultEl && (
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              {isAr
                ? 'كل العناصر قابلة للدمج! اضغط على أي عنصرين بالأسفل لتجربة النتيجة'
                : 'Every element can be merged! Tap any two elements below to combine them'}
            </span>
          )}
        </p>
      </div>

      {/* Discovered Elements Palette */}
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
        {discovered.map((id) => {
          const el = allElements[id];
          if (!el) return null;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectElement(id)}
              className="flex min-h-[74px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 text-center transition-all duration-150 hover:-translate-y-0.5 hover:border-amber-500 active:scale-[0.97] dark:border-white/8 dark:bg-[#151921] dark:hover:border-amber-400 cursor-pointer"
            >
              <span className="text-2xl" aria-hidden="true">{el.icon}</span>
              <span className="mt-1 line-clamp-1 text-xs font-semibold text-slate-800 dark:text-slate-100">
                {isAr ? el.ar : el.en}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
