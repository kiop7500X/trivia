// Procedural Web Audio API horror sound engine (no external audio files required)

let audioCtx: AudioContext | null = null;
let droneGain: GainNode | null = null;
let droneOscA: OscillatorNode | null = null;
let droneOscB: OscillatorNode | null = null;
let droneActive = false;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    audioCtx = new AudioCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function startHorrorAmbience(enabled: boolean): void {
  if (!enabled) {
    stopHorrorAmbience();
    return;
  }
  const ctx = getCtx();
  if (!ctx || droneActive) return;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 1.8);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 180;

  const oscA = ctx.createOscillator();
  oscA.type = 'sawtooth';
  oscA.frequency.value = 41.2; // E1 low dread

  const oscB = ctx.createOscillator();
  oscB.type = 'triangle';
  oscB.frequency.value = 61.7; // slightly dissonant fifth

  oscA.connect(filter);
  oscB.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  oscA.start();
  oscB.start();

  droneGain = gain;
  droneOscA = oscA;
  droneOscB = oscB;
  droneActive = true;
}

export function stopHorrorAmbience(): void {
  if (!droneActive) return;
  try {
    const ctx = audioCtx;
    if (droneGain && ctx) {
      droneGain.gain.cancelScheduledValues(ctx.currentTime);
      droneGain.gain.setValueAtTime(droneGain.gain.value || 0.01, ctx.currentTime);
      droneGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    }
    const a = droneOscA;
    const b = droneOscB;
    window.setTimeout(() => {
      try { a?.stop(); a?.disconnect(); } catch { /* ignore */ }
      try { b?.stop(); b?.disconnect(); } catch { /* ignore */ }
    }, 380);
  } catch {
    // ignore cleanup errors
  }
  droneOscA = null;
  droneOscB = null;
  droneGain = null;
  droneActive = false;
}

export function playHorrorFootstep(onWood = true): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  const base = onWood ? 95 + Math.random() * 28 : 135 + Math.random() * 35;
  osc.frequency.setValueAtTime(base, t);
  osc.frequency.exponentialRampToValueAtTime(34, t + 0.08);
  g.gain.setValueAtTime(0.075, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.1);
}

export function playDoorCreak(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(160, t);
  osc.frequency.linearRampToValueAtTime(112, t + 0.25);
  osc.frequency.linearRampToValueAtTime(148, t + 0.55);
  filter.type = 'bandpass';
  filter.frequency.value = 340;
  filter.Q.value = 6;
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.11, t + 0.08);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
  osc.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.66);
}

export function playLockedRattle(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  for (let i = 0; i < 2; i++) {
    const start = t + i * 0.09;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140 - i * 18, start);
    osc.frequency.exponentialRampToValueAtTime(60, start + 0.05);
    g.gain.setValueAtTime(0.08, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.06);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.07);
  }
}

export function playItemPickup(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  [523.25, 659.25, 783.99].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const st = t + idx * 0.07;
    osc.frequency.setValueAtTime(freq, st);
    g.gain.setValueAtTime(0.08, st);
    g.gain.exponentialRampToValueAtTime(0.001, st + 0.24);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(st);
    osc.stop(st + 0.26);
  });
}

export function playSafeBeep(ok = true): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(ok ? 880 : 210, t);
  g.gain.setValueAtTime(0.08, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + (ok ? 0.09 : 0.22));
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.25);
}

export function playHeartbeat(intensity = 0.6): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const vol = Math.min(0.24, Math.max(0.04, intensity * 0.2));
  [0, 0.22].forEach((offset, i) => {
    const st = t + offset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(i === 0 ? 64 : 52, st);
    osc.frequency.exponentialRampToValueAtTime(28, st + 0.14);
    g.gain.setValueAtTime(i === 0 ? vol : vol * 0.7, st);
    g.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(st);
    osc.stop(st + 0.18);
  });
}

export function playShadowDashWhoosh(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.55);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(900, t);
  filter.frequency.exponentialRampToValueAtTime(160, t + 0.5);
  filter.Q.value = 1.8;

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.26, t + 0.08);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.54);

  src.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  src.start(t);
}

export function playJumpscareScream(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;

  // Massive sub-bass shock hit
  const bass = ctx.createOscillator();
  const bassG = ctx.createGain();
  bass.type = 'sawtooth';
  bass.frequency.setValueAtTime(125, t);
  bass.frequency.exponentialRampToValueAtTime(28, t + 0.9);
  bassG.gain.setValueAtTime(0.32, t);
  bassG.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
  bass.connect(bassG);
  bassG.connect(ctx.destination);
  bass.start(t);
  bass.stop(t + 1.0);

  // Dissonant screeching chord
  [680, 912, 1290].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = idx === 1 ? 'square' : 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * (idx % 2 === 0 ? 1.38 : 0.62), t + 0.72);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.9);
  });

  // Harsh static burst for crisp jumpscare punch
  const len = Math.floor(ctx.sampleRate * 0.48);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const nFilter = ctx.createBiquadFilter();
  nFilter.type = 'highpass';
  nFilter.frequency.value = 1100;
  const nG = ctx.createGain();
  nG.gain.setValueAtTime(0.24, t);
  nG.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
  src.connect(nFilter);
  nFilter.connect(nG);
  nG.connect(ctx.destination);
  src.start(t);
}

export function playEscapeVictory(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  [261.63, 329.63, 392.0, 523.25].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const st = t + idx * 0.14;
    osc.frequency.setValueAtTime(freq, st);
    g.gain.setValueAtTime(0.12, st);
    g.gain.exponentialRampToValueAtTime(0.001, st + 0.85);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(st);
    osc.stop(st + 0.9);
  });
}
