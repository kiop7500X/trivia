// Synthesized Web Audio API sound effects — gentle, tactile feedback with zero external assets.

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const startTime = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

export function playClickSound(): void {
  playTone(520, 0.06, 'triangle', 0.05, 0);
}

export function playCorrectSound(): void {
  playTone(523.25, 0.14, 'triangle', 0.08, 0);
  playTone(659.25, 0.18, 'triangle', 0.08, 0.07);
}

export function playWrongSound(): void {
  playTone(260, 0.14, 'sine', 0.07, 0);
  playTone(205, 0.2, 'sine', 0.06, 0.08);
}

export function playFinishSound(isHighScore: boolean): void {
  if (isHighScore) {
    playTone(523.25, 0.16, 'triangle', 0.08, 0);
    playTone(659.25, 0.16, 'triangle', 0.08, 0.09);
    playTone(783.99, 0.18, 'triangle', 0.08, 0.18);
    playTone(1046.5, 0.34, 'triangle', 0.09, 0.27);
  } else {
    playTone(440, 0.16, 'triangle', 0.07, 0);
    playTone(554.37, 0.24, 'triangle', 0.07, 0.1);
  }
}

export function playPadTone(padIndex: number): void {
  const notes = [329.63, 440, 554.37, 659.25];
  playTone(notes[padIndex] ?? 440, 0.24, 'triangle', 0.08, 0);
}
