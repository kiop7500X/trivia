// Pure Web Audio API sound effects for Football Career 3D matches (zero external files)
let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function playKickSound(power = 0.7): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(145 + power * 70, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
  gain.gain.setValueAtTime(0.24 * Math.max(0.4, power), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  osc.connect(gain).connect(a.destination);
  osc.start(now);
  osc.stop(now + 0.13);
}

export function playPassSound(): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(210, now);
  osc.frequency.exponentialRampToValueAtTime(85, now + 0.06);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
  osc.connect(gain).connect(a.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

export function playDribbleSound(): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(180, now);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
  osc.frequency.exponentialRampToValueAtTime(160, now + 0.18);
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
  osc.connect(gain).connect(a.destination);
  osc.start(now);
  osc.stop(now + 0.2);
}

export function playWhistleSound(long = false): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  const dur = long ? 0.55 : 0.22;
  const osc = a.createOscillator();
  const lfo = a.createOscillator();
  const lfoGain = a.createGain();
  const gain = a.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(2650, now);
  lfo.frequency.setValueAtTime(28, now);
  lfoGain.gain.setValueAtTime(140, now);
  lfo.connect(lfoGain).connect(osc.frequency);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.13, now + 0.02);
  gain.gain.setValueAtTime(0.12, now + dur - 0.05);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  osc.connect(gain).connect(a.destination);
  osc.start(now);
  lfo.start(now);
  osc.stop(now + dur + 0.02);
  lfo.stop(now + dur + 0.02);
}

export function playCrowdRoar(): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  const bufferSize = Math.floor(a.sampleRate * 1.9);
  const buffer = a.createBuffer(1, bufferSize, a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.7;
  }
  const noise = a.createBufferSource();
  noise.buffer = buffer;

  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(620, now);
  filter.frequency.exponentialRampToValueAtTime(980, now + 0.4);
  filter.frequency.exponentialRampToValueAtTime(520, now + 1.8);
  filter.Q.setValueAtTime(0.9, now);

  const gain = a.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.24, now + 0.14);
  gain.gain.setValueAtTime(0.22, now + 0.9);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);

  noise.connect(filter).connect(gain).connect(a.destination);
  noise.start(now);
  noise.stop(now + 1.9);
}

export function playGoalFanfare(): void {
  const a = getCtx();
  if (!a) return;
  playCrowdRoar();
  const now = a.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = 'triangle';
    const t0 = now + i * 0.095;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.14, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.36);
    osc.connect(gain).connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + 0.38);
  });
}

export function playPostClang(): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(190, now + 0.18);
  gain.gain.setValueAtTime(0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  osc.connect(gain).connect(a.destination);
  osc.start(now);
  osc.stop(now + 0.24);
}

export function playSlideSound(): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  const bufLen = Math.floor(a.sampleRate * 0.42);
  const buf = a.createBuffer(1, bufLen, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * 0.65;
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(950, now);
  filter.frequency.exponentialRampToValueAtTime(320, now + 0.4);
  filter.Q.setValueAtTime(1.1, now);
  const gain = a.createGain();
  gain.gain.setValueAtTime(0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.41);
  src.connect(filter).connect(gain).connect(a.destination);
  src.start(now);
  src.stop(now + 0.42);
}

export function playSlapSound(): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  // Crisp comedic smack crack!
  const bufLen = Math.floor(a.sampleRate * 0.14);
  const buf = a.createBuffer(1, bufLen, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufLen; i++) {
    const env = Math.pow(1 - i / bufLen, 2.2);
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(650, now);
  const gain = a.createGain();
  gain.gain.setValueAtTime(0.55, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
  src.connect(filter).connect(gain).connect(a.destination);
  src.start(now);
  src.stop(now + 0.14);

  // Cartoon boing fall undertone
  const osc = a.createOscillator();
  const oGain = a.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(480, now + 0.04);
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.38);
  oGain.gain.setValueAtTime(0.16, now + 0.04);
  oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
  osc.connect(oGain).connect(a.destination);
  osc.start(now + 0.04);
  osc.stop(now + 0.42);
}

export function playCardSound(isRed: boolean): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  const notes = isRed ? [290, 220, 155] : [520, 440];
  notes.forEach((f, idx) => {
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = isRed ? 'sawtooth' : 'triangle';
    const t0 = now + idx * 0.12;
    osc.frequency.setValueAtTime(f, t0);
    gain.gain.setValueAtTime(isRed ? 0.16 : 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
    osc.connect(gain).connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + 0.24);
  });
}

export function playPowerChargeSound(): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(110, now);
  osc.frequency.exponentialRampToValueAtTime(420, now + 0.34);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.14, now + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
  osc.connect(gain).connect(a.destination);
  osc.start(now);
  osc.stop(now + 0.39);
}

export function playPowerShotSound(): void {
  const a = getCtx();
  if (!a) return;
  const now = a.currentTime;
  // Sub bass thunder boom
  const sub = a.createOscillator();
  const subG = a.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(195, now);
  sub.frequency.exponentialRampToValueAtTime(28, now + 0.36);
  subG.gain.setValueAtTime(0.45, now);
  subG.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
  sub.connect(subG).connect(a.destination);
  sub.start(now);
  sub.stop(now + 0.4);

  // Air-rip crack noise burst
  const bufLen = Math.floor(a.sampleRate * 0.24);
  const buf = a.createBuffer(1, bufLen, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufLen; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 1.5);
  }
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1200, now);
  filter.frequency.exponentialRampToValueAtTime(260, now + 0.23);
  filter.Q.setValueAtTime(0.8, now);
  const nGain = a.createGain();
  nGain.gain.setValueAtTime(0.36, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
  src.connect(filter).connect(nGain).connect(a.destination);
  src.start(now);
  src.stop(now + 0.25);
}
