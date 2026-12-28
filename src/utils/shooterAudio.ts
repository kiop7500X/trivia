import type { ShooterWeaponArchetype } from '../types';

let shooterCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!shooterCtx) {
    shooterCtx = new AudioCtx();
  }
  if (shooterCtx.state === 'suspended') {
    shooterCtx.resume().catch(() => {});
  }
  return shooterCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.9);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

export function playGunshot(
  archetype: ShooterWeaponArchetype,
  volumeScale = 1,
  suppressed = false
): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  const punch = ctx.createOscillator();
  const punchGain = ctx.createGain();

  const supMult = suppressed ? 0.65 : 1;

  if (archetype === 'rifle') {
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(suppressed ? 950 : 1400, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.14);
    filter.Q.value = 0.8;
    gain.gain.setValueAtTime(0.32 * volumeScale * supMult, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (suppressed ? 0.1 : 0.15));

    punch.type = 'triangle';
    punch.frequency.setValueAtTime(175, now);
    punch.frequency.exponentialRampToValueAtTime(52, now + 0.08);
    punchGain.gain.setValueAtTime(0.24 * volumeScale * supMult, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  } else if (archetype === 'lmg') {
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1850, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 0.19);
    gain.gain.setValueAtTime(0.36 * volumeScale, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    punch.type = 'sawtooth';
    punch.frequency.setValueAtTime(150, now);
    punch.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    punchGain.gain.setValueAtTime(0.25 * volumeScale, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  } else if (archetype === 'smg') {
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(suppressed ? 1200 : 1950, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.09);
    filter.Q.value = 1.1;
    gain.gain.setValueAtTime(0.22 * volumeScale * supMult, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    punch.type = 'triangle';
    punch.frequency.setValueAtTime(240, now);
    punch.frequency.exponentialRampToValueAtTime(85, now + 0.05);
    punchGain.gain.setValueAtTime(0.15 * volumeScale * supMult, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
  } else if (archetype === 'dmr') {
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1550, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.24);
    filter.Q.value = 0.7;
    gain.gain.setValueAtTime(0.38 * volumeScale * supMult, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    punch.type = 'sawtooth';
    punch.frequency.setValueAtTime(160, now);
    punch.frequency.exponentialRampToValueAtTime(42, now + 0.13);
    punchGain.gain.setValueAtTime(0.26 * volumeScale * supMult, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
  } else if (archetype === 'shotgun') {
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.34);
    gain.gain.setValueAtTime(0.45 * volumeScale, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    punch.type = 'sine';
    punch.frequency.setValueAtTime(140, now);
    punch.frequency.exponentialRampToValueAtTime(36, now + 0.22);
    punchGain.gain.setValueAtTime(0.38 * volumeScale, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
  } else if (archetype === 'sniper') {
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(suppressed ? 1150 : 1950, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.5);
    filter.Q.value = 0.55;
    gain.gain.setValueAtTime(0.5 * volumeScale * supMult, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);

    punch.type = 'sawtooth';
    punch.frequency.setValueAtTime(220, now);
    punch.frequency.exponentialRampToValueAtTime(34, now + 0.22);
    punchGain.gain.setValueAtTime(0.34 * volumeScale * supMult, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
  } else if (archetype === 'magnum') {
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1350, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.22);
    filter.Q.value = 0.6;
    gain.gain.setValueAtTime(0.36 * volumeScale, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    punch.type = 'sawtooth';
    punch.frequency.setValueAtTime(200, now);
    punch.frequency.exponentialRampToValueAtTime(48, now + 0.12);
    punchGain.gain.setValueAtTime(0.28 * volumeScale, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
  } else {
    // pistol
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(suppressed ? 1050 : 1280, now);
    filter.frequency.exponentialRampToValueAtTime(310, now + 0.12);
    filter.Q.value = 0.7;
    gain.gain.setValueAtTime(0.25 * volumeScale * supMult, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    punch.type = 'triangle';
    punch.frequency.setValueAtTime(215, now);
    punch.frequency.exponentialRampToValueAtTime(68, now + 0.07);
    punchGain.gain.setValueAtTime(0.2 * volumeScale * supMult, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  }

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  punch.connect(punchGain);
  punchGain.connect(ctx.destination);

  noise.start(now);
  noise.stop(now + 0.6);
  punch.start(now);
  punch.stop(now + 0.26);
}

export function playLevelUpSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + i * 0.055);
    g.gain.setValueAtTime(0.09, now + i * 0.055);
    g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.18);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + i * 0.055);
    osc.stop(now + i * 0.055 + 0.2);
  });
}

export function playSlideSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(700, now);
  filter.frequency.exponentialRampToValueAtTime(260, now + 0.48);
  filter.Q.value = 1.4;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.01, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.55);
}

export function playWeaponSwitchSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.055);
  g.gain.setValueAtTime(0.05, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.07);
}

export function playReloadSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const click = (time: number, freq: number, dur = 0.05) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.6, time + dur);
    g.gain.setValueAtTime(0.06, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  };

  click(now + 0.02, 420);
  click(now + 0.34, 620);
  click(now + 0.62, 860, 0.06);
}

export function playHitmarkerSound(isHeadshot: boolean): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = isHeadshot ? 'sine' : 'triangle';
  osc.frequency.setValueAtTime(isHeadshot ? 1480 : 980, now);
  osc.frequency.exponentialRampToValueAtTime(isHeadshot ? 2100 : 620, now + 0.06);
  g.gain.setValueAtTime(isHeadshot ? 0.14 : 0.08, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

export function playKillSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(587.33, now);
  osc.frequency.setValueAtTime(880, now + 0.06);
  g.gain.setValueAtTime(0.11, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.24);
}

export function playPlayerHurtSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(125, now);
  osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);
  g.gain.setValueAtTime(0.16, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.19);
}

export function playEmptyClick(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(1100, now);
  g.gain.setValueAtTime(0.04, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.035);
}

export function playGrenadeThrowSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(900, now);
  filter.frequency.exponentialRampToValueAtTime(320, now + 0.16);
  filter.Q.value = 1.6;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.01, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.2);

  // Pin click metallic ping
  const pin = ctx.createOscillator();
  const pg = ctx.createGain();
  pin.type = 'triangle';
  pin.frequency.setValueAtTime(2200, now);
  pin.frequency.exponentialRampToValueAtTime(1400, now + 0.05);
  pg.gain.setValueAtTime(0.07, now);
  pg.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  pin.connect(pg);
  pg.connect(ctx.destination);
  pin.start(now);
  pin.stop(now + 0.07);
}

export function playExplosionSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1600, now);
  filter.frequency.exponentialRampToValueAtTime(95, now + 0.85);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.62, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.9);

  const boom = ctx.createOscillator();
  const bg = ctx.createGain();
  boom.type = 'sine';
  boom.frequency.setValueAtTime(135, now);
  boom.frequency.exponentialRampToValueAtTime(24, now + 0.52);
  bg.gain.setValueAtTime(0.58, now);
  bg.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
  boom.connect(bg);
  bg.connect(ctx.destination);
  boom.start(now);
  boom.stop(now + 0.58);
}

export function playJumpPadSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(165, now);
  osc.frequency.exponentialRampToValueAtTime(760, now + 0.24);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.42);
  g.gain.setValueAtTime(0.02, now);
  g.gain.linearRampToValueAtTime(0.18, now + 0.04);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, now);

  osc.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.48);

  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const nf = ctx.createBiquadFilter();
  nf.type = 'bandpass';
  nf.frequency.setValueAtTime(600, now);
  nf.frequency.exponentialRampToValueAtTime(2200, now + 0.32);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.01, now);
  ng.gain.linearRampToValueAtTime(0.11, now + 0.06);
  ng.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

  noise.connect(nf);
  nf.connect(ng);
  ng.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.38);
}


