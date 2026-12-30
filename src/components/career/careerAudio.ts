// Gentle, non-intrusive audio for Football Career 3D (piercing whistles, sawtooth drones, and static noise removed)
let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function playKickSound(power = 0.6): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(115 + power * 30, now);
  osc.frequency.exponentialRampToValueAtTime(46, now + 0.09);
  gain.gain.setValueAtTime(0.08 * Math.max(0.4, Math.min(1, power)), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
  osc.connect(gain).connect(a.destination);
  osc.start(now);
  osc.stop(now + 0.11);
}

export function playPassSound(): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.exponentialRampToValueAtTime(72, now + 0.055);
  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  osc.connect(gain).connect(a.destination);
  osc.start(now);
  osc.stop(now + 0.065);
}

export function playSaveSound(): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(180, now);
  osc.frequency.exponentialRampToValueAtTime(95, now + 0.1);
  gain.gain.setValueAtTime(0.1, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(gain).connect(a.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

// Harsh/annoying effects intentionally silenced per user request
export function playDribbleSound(): void {}
export function playWhistleSound(_long = false): void {}
export function playCrowdRoar(): void {}
export function playPostClang(): void {}
export function playSlideSound(): void {}
export function playSlapSound(): void {}
export function playCardSound(_isRed: boolean): void {}
export function playPowerChargeSound(): void {}

export function playPowerShotSound(): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  const sub = a.createOscillator();
  const subG = a.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(135, now);
  sub.frequency.exponentialRampToValueAtTime(38, now + 0.22);
  subG.gain.setValueAtTime(0.14, now);
  subG.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
  sub.connect(subG).connect(a.destination);
  sub.start(now);
  sub.stop(now + 0.25);
}

export function playGoalFanfare(): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  const notes = [392.0, 493.88, 587.33];
  notes.forEach((freq, i) => {
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = 'sine';
    const t0 = now + i * 0.11;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.07, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
    osc.connect(gain).connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + 0.3);
  });
}
