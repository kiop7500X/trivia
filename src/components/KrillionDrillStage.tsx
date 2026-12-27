import { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Timer } from 'lucide-react';
import {
  EARTH_LAYERS,
  getLayerForDepth,
  getNextLayerForDepth,
  type KrillionRarity,
} from '../data/krillion';
import type { Language } from '../types';
import { KrillionCharacterDrill } from './KrillionCharacterDrill';

interface KrillionDrillStageProps {
  gameId: string;
  targetDepth: number;
  lastEarned: number;
  lastRarity: KrillionRarity | null;
  isTimedOut: boolean;
  isWrongFinal: boolean;
  lang: Language;
}

/** Pixels per layer band inside the scrolling underground world */
const BAND_HEIGHT = 240;
/** Viewport height of the stage window */
const STAGE_HEIGHT = 360;
/** Y position inside the stage where the mascot & drill bit sit */
const CHARACTER_ANCHOR_Y = 175;

/** Deterministic pseudo-random helper so pebbles/ores stay anchored cleanly in each layer */
function seeded(idx: number, salt: number): number {
  const x = Math.sin(idx * 127.1 + salt * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** Converts a depth in meters smoothly into world-space Y pixels across the 8 equal visual layer bands */
function depthToWorldY(depth: number): number {
  if (depth <= 0) return 0;
  const maxIdx = EARTH_LAYERS.length - 1;
  for (let i = 0; i < maxIdx; i++) {
    const curr = EARTH_LAYERS[i].minDepth;
    const next = EARTH_LAYERS[i + 1].minDepth;
    if (depth < next) {
      const ratio = (depth - curr) / (next - curr);
      return i * BAND_HEIGHT + ratio * BAND_HEIGHT;
    }
  }
  const extra = Math.min(200, ((depth - EARTH_LAYERS[maxIdx].minDepth) / 1000) * BAND_HEIGHT);
  return maxIdx * BAND_HEIGHT + extra;
}

/** Rich visual props drawn on the left and right strata walls surrounding the drill tunnel */
function LayerDecor({ layerId }: { layerId: string }) {
  const props = useMemo(() => {
    const count = 14;
    return Array.from({ length: count }).map((_, i) => {
      // Spread decor on left side (2%–36%) and right side (64%–98%) around the central carved tunnel
      const isLeft = i % 2 === 0;
      const x = isLeft ? 3 + seeded(i, 1) * 32 : 65 + seeded(i, 2) * 32;
      const y = 12 + seeded(i, 3) * (BAND_HEIGHT - 28);
      const size = 6 + seeded(i, 4) * 14;
      const rot = Math.round(seeded(i, 5) * 180);
      return { x, y, size, rot, isLeft, id: `${layerId}-${i}` };
    });
  }, [layerId]);

  if (layerId === 'surface') {
    return (
      <>
        {/* Sky gradient cap + fluffy clouds + sunlit grass line */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[145px] bg-gradient-to-b from-sky-400 via-sky-300 to-sky-100 dark:from-indigo-950 dark:via-slate-900 dark:to-emerald-950" />
        {/* Sun / Moon */}
        <div className="pointer-events-none absolute right-[12%] top-6 h-12 w-12 rounded-full bg-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.75)] dark:bg-slate-200 dark:shadow-[0_0_24px_rgba(226,232,240,0.45)]" />
        {/* Fluffy clouds */}
        <div className="pointer-events-none absolute left-[10%] top-8 h-6 w-20 rounded-full bg-white/85 dark:bg-white/15" />
        <div className="pointer-events-none absolute left-[15%] top-5 h-6 w-12 rounded-full bg-white/90 dark:bg-white/15" />
        <div className="pointer-events-none absolute left-[62%] top-14 h-5 w-24 rounded-full bg-white/75 dark:bg-white/10" />
        {/* Lush Grass ridge */}
        <div className="pointer-events-none absolute inset-x-0 top-[140px] h-8 border-t-4 border-emerald-400 bg-gradient-to-b from-emerald-600 to-emerald-800 shadow-inner" />
        {/* Dirt transition under grass */}
        <div className="pointer-events-none absolute inset-x-0 top-[172px] bottom-0 bg-gradient-to-b from-amber-800 via-amber-900 to-stone-900" />
        {props.slice(0, 8).map((p) => (
          <div
            key={p.id}
            className="pointer-events-none absolute rounded-full bg-stone-950/35"
            style={{
              left: `${p.x}%`,
              top: `${182 + (p.y % 48)}px`,
              width: `${p.size}px`,
              height: `${p.size * 0.65}px`,
              transform: `rotate(${p.rot}deg)`,
            }}
          />
        ))}
      </>
    );
  }

  return (
    <>
      {/* Subtle horizontal geological strata lines */}
      <div className="pointer-events-none absolute inset-x-0 top-[28%] h-2 bg-black/15" />
      <div className="pointer-events-none absolute inset-x-0 top-[62%] h-3 bg-white/5" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-black/25" />

      {props.map((p) => {
        if (layerId === 'topsoil') {
          return (
            <div
              key={p.id}
              className="pointer-events-none absolute rounded-full bg-stone-950/40 border border-amber-700/30"
              style={{
                left: `${p.x}%`,
                top: `${p.y}px`,
                width: `${p.size * 1.1}px`,
                height: `${p.size * 0.7}px`,
                transform: `rotate(${p.rot}deg)`,
              }}
            />
          );
        }
        if (layerId === 'stone') {
          return (
            <div
              key={p.id}
              className="pointer-events-none absolute rounded-sm bg-slate-500/35 border border-slate-400/25"
              style={{
                left: `${p.x}%`,
                top: `${p.y}px`,
                width: `${p.size * 1.4}px`,
                height: `${p.size * 0.85}px`,
                transform: `rotate(${p.rot % 45}deg)`,
              }}
            />
          );
        }
        if (layerId === 'coal') {
          return (
            <div
              key={p.id}
              className="pointer-events-none absolute rounded bg-neutral-950 border border-slate-600/30 shadow-inner"
              style={{
                left: `${p.x}%`,
                top: `${p.y}px`,
                width: `${p.size * 1.2}px`,
                height: `${p.size * 0.9}px`,
                transform: `rotate(${p.rot}deg)`,
              }}
            />
          );
        }
        if (layerId === 'gold') {
          return (
            <div
              key={p.id}
              className="pointer-events-none absolute rounded-md bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 shadow-[0_0_12px_rgba(245,158,11,0.6)]"
              style={{
                left: `${p.x}%`,
                top: `${p.y}px`,
                width: `${p.size}px`,
                height: `${p.size * 0.85}px`,
                transform: `rotate(${p.rot}deg)`,
              }}
            />
          );
        }
        if (layerId === 'diamond') {
          return (
            <div
              key={p.id}
              className="pointer-events-none absolute bg-gradient-to-br from-cyan-200 via-cyan-400 to-sky-600 shadow-[0_0_14px_rgba(34,211,238,0.75)]"
              style={{
                left: `${p.x}%`,
                top: `${p.y}px`,
                width: `${p.size * 0.95}px`,
                height: `${p.size * 0.95}px`,
                transform: `rotate(45deg)`,
              }}
            />
          );
        }
        if (layerId === 'magma') {
          return (
            <div
              key={p.id}
              className="pointer-events-none absolute rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-red-600 opacity-85 animate-pulse shadow-[0_0_16px_rgba(249,115,22,0.85)]"
              style={{
                left: `${p.x}%`,
                top: `${p.y}px`,
                width: `${p.size * 2.1}px`,
                height: `${Math.max(5, p.size * 0.45)}px`,
                transform: `rotate(${(p.rot % 24) - 12}deg)`,
              }}
            />
          );
        }
        // core
        return (
          <div
            key={p.id}
            className="pointer-events-none absolute rounded-full bg-yellow-200/80 animate-ping shadow-[0_0_18px_rgba(253,224,71,0.9)]"
            style={{
              left: `${p.x}%`,
              top: `${p.y}px`,
              width: `${p.size * 0.9}px`,
              height: `${p.size * 0.9}px`,
            }}
          />
        );
      })}
    </>
  );
}

const PARTICLE_COLORS: Record<KrillionRarity, string[]> = {
  common: ['#d6d3d1', '#a8a29e', '#e7e5e4'],
  uncommon: ['#34d399', '#6ee7b7', '#d97706'],
  rare: ['#38bdf8', '#7dd3fc', '#cbd5e1'],
  epic: ['#c084fc', '#e879f9', '#fde047'],
  legendary: ['#facc15', '#fb923c', '#fef08a', '#22d3ee'],
};

export function KrillionDrillStage({
  gameId,
  targetDepth,
  lastEarned,
  lastRarity,
  isTimedOut,
  isWrongFinal,
  lang,
}: KrillionDrillStageProps) {
  const isAr = lang === 'ar';
  const [displayDepth, setDisplayDepth] = useState(targetDepth);
  const [isAnimating, setIsAnimating] = useState(false);
  const [layerBanner, setLayerBanner] = useState<{ index: number; label: string } | null>(null);
  const [tick, setTick] = useState(0);

  const prevDepthRef = useRef(targetDepth);
  const prevLayerIdxRef = useRef(0);
  const bannerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  // Reset immediately when starting a new game run (targetDepth goes back to 0)
  useEffect(() => {
    if (targetDepth < prevDepthRef.current) {
      prevDepthRef.current = targetDepth;
      prevLayerIdxRef.current = 0;
      setDisplayDepth(targetDepth);
      setIsAnimating(false);
      setLayerBanner(null);
      return;
    }

    if (targetDepth === prevDepthRef.current) return;

    const from = prevDepthRef.current;
    const to = targetDepth;
    const delta = to - from;
    // Longer, more dramatic drill descent for rarer deeper answers!
    const duration = Math.min(2500, Math.max(950, 750 + delta * 1.9));
    const startTime = performance.now();
    let rafId = 0;
    setIsAnimating(true);

    const step = (now: number) => {
      const p = Math.min(1, (now - startTime) / duration);
      // Smooth cubic ease-out with energetic start
      const eased = 1 - Math.pow(1 - p, 2.7);
      const curr = from + delta * eased;
      setDisplayDepth(curr);
      setTick(now);

      const currLayer = getLayerForDepth(curr);
      const currIdx = EARTH_LAYERS.findIndex((l) => l.id === currLayer.id);
      if (currIdx > prevLayerIdxRef.current) {
        prevLayerIdxRef.current = currIdx;
        setLayerBanner({
          index: currIdx + 1,
          label: isAr ? currLayer.labelAr : currLayer.labelEn,
        });
        if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = window.setTimeout(() => setLayerBanner(null), 2000);
      }

      if (p < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevDepthRef.current = to;
        setDisplayDepth(to);
        setIsAnimating(false);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [targetDepth, isAr]);

  const currentLayer = getLayerForDepth(displayDepth);
  const currentLayerIdx = Math.max(
    0,
    EARTH_LAYERS.findIndex((l) => l.id === currentLayer.id)
  );
  const nextLayer = getNextLayerForDepth(displayDepth);

  // World scroll transform keeps the drilling character centered while earth layers rush upward around it!
  const worldY = depthToWorldY(displayDepth);
  const translateY = CHARACTER_ANCHOR_Y - (worldY + 135);
  const shakeX = isAnimating ? Math.sin(tick * 0.14) * 3.5 : 0;
  const shakeY = isAnimating ? Math.cos(tick * 0.21) * 2.5 : 0;
  const pColors = lastRarity ? PARTICLE_COLORS[lastRarity] : PARTICLE_COLORS.common;
  const carvedHeight = Math.max(0, worldY + 135 - 140);

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border-2 shadow-md transition-colors ${
        isTimedOut
          ? 'border-rose-500 shadow-rose-500/20'
          : isAnimating
            ? 'border-amber-400 shadow-amber-500/25'
            : 'border-slate-300 dark:border-white/12'
      }`}
      aria-label={isAr ? 'مشهد الحفر المتحرك' : 'Animated drilling scene'}
    >
      {/* Viewport Window */}
      <div
        className="relative w-full overflow-hidden bg-stone-950"
        style={{
          height: `${STAGE_HEIGHT}px`,
          transform: isAnimating ? `translate(${shakeX}px, ${shakeY}px)` : undefined,
        }}
      >
        {/* Scrolling Layered Underground World */}
        <div
          className="absolute inset-x-0 top-0 will-change-transform"
          style={{
            height: `${EARTH_LAYERS.length * BAND_HEIGHT + 240}px`,
            transform: `translateY(${translateY}px)`,
          }}
        >
          {EARTH_LAYERS.map((layer, idx) => (
            <div
              key={layer.id}
              className={`relative w-full overflow-hidden bg-gradient-to-b ${layer.gradientClass}`}
              style={{ height: `${BAND_HEIGHT}px` }}
            >
              <LayerDecor layerId={layer.id} />

              {/* Subtle carved-in side layer milestone marker (clean & atmospheric) */}
              {idx > 0 && (
                <div
                  className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 rounded-md bg-black/45 px-2 py-0.5 text-[10px] font-bold text-white/85 backdrop-blur-xs"
                  dir={isAr ? 'rtl' : 'ltr'}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: layer.accentHex }}
                  />
                  <span>
                    {isAr ? `الطبقة ${idx + 1}: ${layer.labelAr}` : `Layer ${idx + 1}: ${layer.labelEn}`}
                  </span>
                </div>
              )}
              {idx > 0 && (
                <span
                  className="pointer-events-none absolute top-3 right-3 rounded bg-black/40 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white/75"
                  dir="ltr"
                >
                  {layer.minDepth}m
                </span>
              )}
            </div>
          ))}

          {/* Carved Dark Vertical Tunnel Shaft trailing ABOVE the character down from the grass surface */}
          <div
            className="pointer-events-none absolute left-1/2 w-[112px] -translate-x-1/2 border-x-4 border-black/55 bg-gradient-to-r from-black/75 via-stone-950/60 to-black/75 shadow-inner sm:w-[132px]"
            style={{
              top: '142px',
              height: `${Math.max(40, carvedHeight)}px`,
            }}
          >
            {/* Glowing energy lines rushing up along tunnel walls while drilling */}
            {isAnimating && (
              <>
                <div className="absolute inset-y-0 left-1 w-1 bg-gradient-to-b from-transparent via-amber-400/70 to-transparent animate-pulse" />
                <div className="absolute inset-y-0 right-1 w-1 bg-gradient-to-b from-transparent via-amber-400/70 to-transparent animate-pulse" />
              </>
            )}
          </div>
        </div>

        {/* Center Game Character Holding Spinning Drill (stays fixed in view as world scrolls UP!) */}
        <div
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 z-10"
          style={{ top: `${CHARACTER_ANCHOR_Y}px` }}
        >
          {/* Bursting dirt / rock / crystal particles flying from the drill tip */}
          {isAnimating && (
            <div className="pointer-events-none absolute left-1/2 top-[76px] -translate-x-1/2">
              {Array.from({ length: 10 }).map((_, idx) => {
                const side = idx % 2 === 0 ? -1 : 1;
                const phase = ((tick * 0.014 + idx * 0.37) % 1);
                const px = side * (16 + phase * (44 + (idx % 3) * 14));
                const py = -phase * (36 + (idx % 4) * 10) + phase * phase * 24;
                const color = pColors[idx % pColors.length];
                return (
                  <span
                    key={idx}
                    className="absolute block rounded-sm"
                    style={{
                      width: `${5 + (idx % 3) * 3}px`,
                      height: `${5 + (idx % 2) * 3}px`,
                      backgroundColor: color,
                      opacity: 1 - phase,
                      transform: `translate(${px}px, ${py}px) rotate(${phase * 260 * side}deg)`,
                      boxShadow: `0 0 8px ${color}`,
                    }}
                  />
                );
              })}
            </div>
          )}

          <KrillionCharacterDrill
            gameId={gameId}
            isDrilling={isAnimating}
            isTimeout={isTimedOut || isWrongFinal}
            lastEarned={lastEarned}
            lastRarity={lastRarity}
            size="lg"
          />
        </div>

        {/* Dramatic Red Vignette when Timer Expires */}
        {isTimedOut && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-rose-950/50 backdrop-blur-[1px]">
            <div className="mx-4 flex items-center gap-3 rounded-2xl border-2 border-rose-400 bg-rose-950/90 px-6 py-4 text-white shadow-2xl animate-bounce">
              <Timer className="h-7 w-7 text-rose-300" aria-hidden="true" />
              <div>
                <p className="font-display text-lg font-bold sm:text-xl">
                  {isAr ? 'انتهى الوقت! ما جاوبت' : "Time's Up!"}
                </p>
                <p className="text-xs text-rose-200">
                  {isAr ? 'جاري الانتقال للسؤال التالي...' : 'Moving to next prompt...'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Exciting Layer-Break Toast Popup */}
        {layerBanner && !isTimedOut && (
          <div className="pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2 animate-bounce">
            <div className="flex items-center gap-2 whitespace-nowrap rounded-full border border-amber-300 bg-stone-950/90 px-4 py-1.5 text-xs font-bold text-amber-300 shadow-lg shadow-amber-500/30">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isAr
                  ? `اخترقت الطبقة ${layerBanner.index}: ${layerBanner.label}!`
                  : `Entered Layer ${layerBanner.index}: ${layerBanner.label}!`}
              </span>
            </div>
          </div>
        )}

        {/* Compact Corner HUD: Current Depth & Layer Pill */}
        <div
          className={`pointer-events-none absolute top-3.5 z-20 ${
            isAr ? 'right-3.5' : 'left-3.5'
          } rounded-xl border border-white/15 bg-stone-950/75 px-3.5 py-2 text-white backdrop-blur-sm`}
        >
          <p className="text-[10px] font-semibold text-amber-200/80">
            {isAr ? 'العمق / النقاط' : 'Depth / Points'}
          </p>
          <p className="font-mono text-2xl font-extrabold tabular-nums text-amber-400 leading-tight" dir="ltr">
            {Math.round(displayDepth)}
            <span className="ms-1 text-xs font-bold text-white/75">m</span>
          </p>
        </div>

        <div
          className={`pointer-events-none absolute top-3.5 z-20 ${
            isAr ? 'left-3.5' : 'right-3.5'
          } max-w-[180px] rounded-xl border border-white/15 bg-stone-950/75 px-3.5 py-2 text-white backdrop-blur-sm`}
        >
          <div className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: currentLayer.accentHex }}
            />
            <p className="text-[10px] font-semibold text-white/75">
              {isAr ? `الطبقة ${currentLayerIdx + 1} / ${EARTH_LAYERS.length}` : `Layer ${currentLayerIdx + 1} / ${EARTH_LAYERS.length}`}
            </p>
          </div>
          <p className="font-display truncate text-xs font-bold text-white">
            {isAr ? currentLayer.labelAr : currentLayer.labelEn}
          </p>
          {nextLayer && (
            <p className="mt-0.5 font-mono text-[10px] text-amber-300/90" dir="ltr">
              {Math.max(0, Math.round(nextLayer.minDepth - displayDepth))}m ↓
            </p>
          )}
        </div>

        {/* Thin Vertical Layer Progress Dots on the Edge */}
        <div
          className={`pointer-events-none absolute bottom-3.5 z-20 ${
            isAr ? 'left-3.5' : 'right-3.5'
          } flex flex-col gap-1.5 rounded-full bg-stone-950/60 p-1.5 backdrop-blur-xs`}
        >
          {EARTH_LAYERS.map((layer, idx) => {
            const reached = idx <= currentLayerIdx;
            const active = idx === currentLayerIdx;
            return (
              <span
                key={layer.id}
                className={`block rounded-full transition-all duration-300 ${
                  active ? 'h-3 w-3 ring-2 ring-white' : 'h-2 w-2'
                }`}
                style={{
                  backgroundColor: reached ? layer.accentHex : 'rgba(255,255,255,0.22)',
                }}
                title={isAr ? layer.labelAr : layer.labelEn}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
