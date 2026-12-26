import { useEffect, useRef, useState } from 'react';
import { Gauge, RotateCcw } from 'lucide-react';
import type { Language } from '../../types';
import { playClickSound, playFinishSound } from '../../utils/sound';

interface FpsBenchmarkGameProps {
  lang: Language;
  soundEnabled: boolean;
  onFinish: (avgFps: number) => { isNewBest: boolean };
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
}

const COLORS = ['#f59e0b', '#10b981', '#38bdf8', '#f43f5e', '#a855f7', '#eab308'];

export function FpsBenchmarkGame({ lang, soundEnabled, onFinish }: FpsBenchmarkGameProps) {
  const isAr = lang === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [liveFps, setLiveFps] = useState(0);
  const [avgFps, setAvgFps] = useState(0);
  const [minFps, setMinFps] = useState(0);
  const [maxFps, setMaxFps] = useState(0);
  const [frameMs, setFrameMs] = useState(0);
  const [loadLevel, setLoadLevel] = useState<'normal' | 'high' | 'extreme'>('normal');
  const [testing, setTesting] = useState(false);
  const [testDone, setTestDone] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);

  const countRef = useRef(80);
  const testingRef = useRef(false);
  const samplesRef = useRef<number[]>([]);
  const testStartRef = useRef(0);

  useEffect(() => {
    countRef.current = loadLevel === 'extreme' ? 900 : loadLevel === 'high' ? 350 : 90;
  }, [loadLevel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let particles: Particle[] = [];
    const syncParticles = () => {
      const target = countRef.current;
      const w = canvas.width;
      const h = canvas.height;
      while (particles.length < target) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 4.5,
          vy: (Math.random() - 0.5) * 4.5,
          r: 3 + Math.random() * 6,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
        });
      }
      if (particles.length > target) particles.length = target;
    };

    let raf = 0;
    let last = performance.now();
    let frameCount = 0;
    let fpsTimer = last;

    const loop = (now: number) => {
      const dt = now - last;
      last = now;
      frameCount += 1;

      syncParticles();
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < p.r || p.x > w - p.r) p.vx *= -1;
        if (p.y < p.r || p.y > h - p.r) p.vy *= -1;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (now - fpsTimer >= 250) {
        const currentFps = Math.round((frameCount * 1000) / (now - fpsTimer));
        setLiveFps(currentFps);
        setFrameMs(Math.round(dt * 10) / 10);
        frameCount = 0;
        fpsTimer = now;

        if (testingRef.current) {
          samplesRef.current.push(currentFps);
          if (now - testStartRef.current >= 5000) {
            testingRef.current = false;
            setTesting(false);
            const list = samplesRef.current;
            const avg = Math.round(list.reduce((a, b) => a + b, 0) / Math.max(1, list.length));
            const mn = Math.min(...list);
            const mx = Math.max(...list);
            setAvgFps(avg);
            setMinFps(mn);
            setMaxFps(mx);
            setTestDone(true);
            const saved = onFinish(avg);
            setIsNewBest(saved.isNewBest);
            if (soundEnabled) playFinishSound(saved.isNewBest);
          }
        }
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onFinish, soundEnabled]);

  const startTest = () => {
    if (soundEnabled) playClickSound();
    samplesRef.current = [];
    testStartRef.current = performance.now();
    testingRef.current = true;
    setTestDone(false);
    setIsNewBest(false);
    setTesting(true);
  };

  const fpsGrade =
    avgFps >= 110
      ? isAr ? 'أسطوري (120Hz+)' : 'Elite (120Hz+)'
      : avgFps >= 55
      ? isAr ? 'سلس وممتاز' : 'Smooth 60 FPS'
      : avgFps >= 30
      ? isAr ? 'متوسط' : 'Playable'
      : isAr ? 'منخفض' : 'Low FPS';

  return (
    <div className="space-y-5">
      {/* Live FPS Readouts */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-center dark:border-white/8 dark:bg-[#151921]">
          <p className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'الـ FPS المباشر' : 'Live FPS'}</p>
          <p className="font-mono tabular-nums text-3xl font-bold text-emerald-600 dark:text-emerald-400">
            {liveFps}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-center dark:border-white/8 dark:bg-[#151921]">
          <p className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'زمن الإطار' : 'Frame Time'}</p>
          <p className="font-mono tabular-nums text-3xl font-bold text-slate-900 dark:text-slate-50">
            {frameMs}<span className="text-sm text-slate-500">ms</span>
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-center dark:border-white/8 dark:bg-[#151921]">
          <p className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'أقل / أعلى' : 'Min / Max'}</p>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-slate-50 pt-2">
            {testDone ? `${minFps} / ${maxFps}` : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-center dark:border-white/8 dark:bg-[#151921]">
          <p className="text-xs text-slate-500 dark:text-slate-400">{isAr ? 'التقييم' : 'Rating'}</p>
          <p className="text-sm font-bold text-amber-600 dark:text-amber-400 pt-2">
            {testDone ? fpsGrade : '—'}
          </p>
        </div>
      </div>

      {/* Stress Canvas */}
      <div className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-white/10">
        <canvas ref={canvasRef} width={760} height={280} className="block h-[260px] w-full bg-slate-900" />
        <div className="pointer-events-none absolute start-3 top-3 rounded-lg bg-slate-950/80 px-3 py-1 font-mono text-sm font-bold text-emerald-400 tabular-nums">
          FPS: {liveFps}
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-white/8 dark:bg-[#151921]">
          {(['normal', 'high', 'extreme'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLoadLevel(lvl)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                loadLevel === lvl
                  ? 'bg-white text-amber-600 shadow-sm dark:bg-[#232A38] dark:text-amber-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {lvl === 'normal'
                ? isAr ? 'عادي' : 'Normal'
                : lvl === 'high'
                ? isAr ? 'مرتفع' : 'High'
                : isAr ? 'أقصى ضغط' : 'Extreme'}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={testing}
          onClick={startTest}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-60 cursor-pointer"
        >
          {testDone ? <RotateCcw className="h-4 w-4" aria-hidden="true" /> : <Gauge className="h-4 w-4" aria-hidden="true" />}
          <span>
            {testing
              ? isAr ? 'جارٍ قياس FPS (5 ثوانٍ)...' : 'Benchmarking (5s)...'
              : isAr ? 'ابدأ اختبار الـ FPS (5ث)' : 'Run 5s FPS Test'}
          </span>
        </button>
      </div>

      {testDone && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-center text-sm">
          {isNewBest && (
            <p className="mb-1 text-xs font-bold text-amber-600 dark:text-amber-400">
              {isAr ? 'رقم قياسي جديد!' : 'New Personal Best!'}
            </p>
          )}
          <span className="text-slate-700 dark:text-slate-200">
            {isAr ? `متوسط جهازك: ` : `Your average: `}
          </span>
          <span className="font-mono text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {avgFps} FPS
          </span>
          <span className="mx-2 text-slate-400">·</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">{fpsGrade}</span>
        </div>
      )}
    </div>
  );
}
