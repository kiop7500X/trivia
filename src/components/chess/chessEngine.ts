import { Chess, type Color, type Move, type PieceSymbol } from 'chess.js';

export const CHESS_ELO_OPTIONS: number[] = Array.from({ length: 26 }, (_, i) => 500 + i * 100);

export interface EloTierMeta {
  labelAr: string;
  labelEn: string;
  colorClass: string;
}

export function getEloTierMeta(elo: number): EloTierMeta {
  if (elo <= 800) {
    return { labelAr: 'مبتدئ', labelEn: 'Beginner', colorClass: 'text-emerald-600 dark:text-emerald-400' };
  }
  if (elo <= 1200) {
    return { labelAr: 'هاوي', labelEn: 'Casual', colorClass: 'text-sky-600 dark:text-sky-400' };
  }
  if (elo <= 1600) {
    return { labelAr: 'لاعب نادي', labelEn: 'Club Player', colorClass: 'text-amber-600 dark:text-amber-400' };
  }
  if (elo <= 2000) {
    return { labelAr: 'متقدم', labelEn: 'Expert', colorClass: 'text-orange-600 dark:text-orange-400' };
  }
  if (elo <= 2400) {
    return { labelAr: 'أستاذ دولي', labelEn: 'Master', colorClass: 'text-rose-600 dark:text-rose-400' };
  }
  return { labelAr: 'غراند ماستر', labelEn: 'Grandmaster', colorClass: 'text-purple-600 dark:text-purple-400' };
}

export const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 335,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-Square Tables (White's perspective, index 0 = a8 .. 63 = h1)
const PST_P = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 32, 32, 20, 10, 10,
  5, 5, 12, 27, 27, 12, 5, 5,
  0, 0, 4, 22, 22, 4, 0, 0,
  5, -5, -10, 2, 2, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const PST_N = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 5, 18, 24, 24, 18, 5, -30,
  -30, 5, 18, 24, 24, 18, 5, -30,
  -30, 5, 12, 18, 18, 12, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const PST_B = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 8, 12, 12, 8, 0, -10,
  -10, 6, 8, 12, 12, 8, 6, -10,
  -10, 0, 12, 14, 14, 12, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 6, 0, 0, 0, 0, 6, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

const PST_R = [
  0, 0, 0, 4, 4, 0, 0, 0,
  6, 10, 10, 10, 10, 10, 10, 6,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 4, 8, 8, 4, 0, 0,
];

const PST_Q = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 5, 5, 5, 0, -10,
  -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5,
  -10, 5, 5, 5, 5, 5, 0, -10,
  -10, 0, 5, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
];

const PST_K_MID = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20,
];

const PST_K_END = [
  -50, -40, -30, -20, -20, -30, -40, -50,
  -30, -20, -10, 0, 0, -10, -20, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -30, 0, 0, 0, 0, -30, -30,
  -50, -30, -30, -30, -30, -30, -30, -50,
];

function evaluateBoard(game: Chess): number {
  if (game.isCheckmate()) {
    return game.turn() === 'w' ? -99999 : 99999;
  }
  if (game.isDraw() || game.isStalemate()) return 0;

  const board = game.board();
  let whiteScore = 0;
  let blackScore = 0;
  let whiteBishops = 0;
  let blackBishops = 0;
  let nonPawnMaterial = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      if (piece.type !== 'p' && piece.type !== 'k') {
        nonPawnMaterial += PIECE_VALUES[piece.type];
      }
      if (piece.type === 'b') {
        if (piece.color === 'w') whiteBishops++;
        else blackBishops++;
      }
    }
  }
  const isEndgame = nonPawnMaterial < 2600;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const idx = piece.color === 'w' ? r * 8 + c : (7 - r) * 8 + c;
      let pst = 0;
      if (piece.type === 'p') pst = PST_P[idx];
      else if (piece.type === 'n') pst = PST_N[idx];
      else if (piece.type === 'b') pst = PST_B[idx];
      else if (piece.type === 'r') pst = PST_R[idx];
      else if (piece.type === 'q') pst = PST_Q[idx];
      else pst = isEndgame ? PST_K_END[idx] : PST_K_MID[idx];

      const total = PIECE_VALUES[piece.type] + pst;
      if (piece.color === 'w') whiteScore += total;
      else blackScore += total;
    }
  }

  if (whiteBishops >= 2) whiteScore += 35;
  if (blackBishops >= 2) blackScore += 35;

  return whiteScore - blackScore;
}

function scoreMoveOrder(m: Move): number {
  let s = 0;
  if (m.captured) {
    s += 10 * PIECE_VALUES[m.captured] - PIECE_VALUES[m.piece] + 1000;
  }
  if (m.promotion) s += 850 + PIECE_VALUES[m.promotion];
  if (m.san.includes('+')) s += 300;
  if (m.flags.includes('k') || m.flags.includes('q')) s += 160;
  if (m.to === 'd4' || m.to === 'e4' || m.to === 'd5' || m.to === 'e5') s += 45;
  return s;
}

function quiescence(
  game: Chess,
  alpha: number,
  beta: number,
  maximizing: boolean,
  qDepth: number,
  deadline: number
): number {
  const standPat = evaluateBoard(game);
  if (qDepth <= 0 || performance.now() > deadline) return standPat;

  if (maximizing) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
  }

  const captures = game
    .moves({ verbose: true })
    .filter((m) => m.captured || m.promotion)
    .sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  for (let i = 0; i < captures.length; i++) {
    game.move(captures[i]);
    const score = quiescence(game, alpha, beta, !maximizing, qDepth - 1, deadline);
    game.undo();
    if (maximizing) {
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    } else {
      if (score <= alpha) return alpha;
      if (score < beta) beta = score;
    }
  }
  return maximizing ? alpha : beta;
}

function minimax(
  game: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  useQuiescence: boolean,
  deadline: number
): number {
  if (game.isGameOver()) {
    const ev = evaluateBoard(game);
    return ev > 0 ? ev + depth : ev < 0 ? ev - depth : 0;
  }
  if (depth <= 0 || performance.now() > deadline) {
    return useQuiescence
      ? quiescence(game, alpha, beta, maximizing, 2, deadline)
      : evaluateBoard(game);
  }

  const moves = game.moves({ verbose: true });
  moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  if (maximizing) {
    let best = -Infinity;
    for (let i = 0; i < moves.length; i++) {
      game.move(moves[i]);
      const val = minimax(game, depth - 1, alpha, beta, false, useQuiescence, deadline);
      game.undo();
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = Infinity;
  for (let i = 0; i < moves.length; i++) {
    game.move(moves[i]);
    const val = minimax(game, depth - 1, alpha, beta, true, useQuiescence, deadline);
    game.undo();
    if (val < best) best = val;
    if (val < beta) beta = val;
    if (beta <= alpha) break;
  }
  return best;
}

/**
 * Picks a move scaled cleanly to ELO 500..3000 (step 100).
 * Keeps UI snappy with a hard millisecond deadline!
 */
export function pickChessAiMove(fen: string, elo: number): Move | null {
  const game = new Chess(fen);
  const moves = game.moves({ verbose: true });
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];

  const clamped = Math.max(500, Math.min(3000, elo));
  const maximizing = game.turn() === 'w';

  // Very low ELO: high chance of natural beginner move
  if (clamped <= 700 && Math.random() < (800 - clamped) / 480) {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const depth =
    clamped >= 2500 ? 3 : clamped >= 1700 ? 2 : 2;
  const extraDeep = clamped >= 2700;
  const useQuiescence = clamped >= 1800;
  const timeBudgetMs = clamped >= 2600 ? 480 : clamped >= 2000 ? 300 : clamped >= 1400 ? 180 : 100;
  const deadline = performance.now() + timeBudgetMs;

  // Noise decays steeply from 500 -> 3000
  const noiseAmplitude =
    clamped >= 2800
      ? 0
      : clamped >= 2300
        ? (2800 - clamped) * 0.04
        : clamped >= 1500
          ? 20 + (2300 - clamped) * 0.12
          : 120 + (1500 - clamped) * 0.42;

  moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  const scored: Array<{ move: Move; score: number }> = [];
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    game.move(m);
    const val = minimax(game, depth - 1, -Infinity, Infinity, !maximizing, useQuiescence, deadline);
    game.undo();
    const jitter = noiseAmplitude > 0 ? (Math.random() - 0.5) * 2 * noiseAmplitude : 0;
    scored.push({ move: m, score: maximizing ? val + jitter : -val + jitter });
    if (performance.now() > deadline && i >= 6) break;
  }

  scored.sort((a, b) => b.score - a.score);

  // Quick 1-ply deeper verification on top 4 candidates for 2700–3000 GM feel!
  if (extraDeep && scored.length >= 2 && performance.now() < deadline + 180) {
    const deepDeadline = performance.now() + 260;
    const topN = scored.slice(0, Math.min(4, scored.length));
    for (const cand of topN) {
      game.move(cand.move);
      const val = minimax(game, 3, -Infinity, Infinity, !maximizing, true, deepDeadline);
      game.undo();
      cand.score = maximizing ? val : -val;
    }
    topN.sort((a, b) => b.score - a.score);
    return topN[0].move;
  }

  return scored[0]?.move ?? moves[0];
}

export function computeMaterialDiff(game: Chess): {
  capturedByWhite: PieceSymbol[];
  capturedByBlack: PieceSymbol[];
  advantage: number; // positive = white ahead
} {
  const startCounts: Record<PieceSymbol, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
  const curW: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  const curB: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  const board = game.board();

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const pc = board[r][c];
      if (!pc) continue;
      if (pc.color === 'w') curW[pc.type] += 1;
      else curB[pc.type] += 1;
    }
  }

  const order: PieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];
  const capturedByWhite: PieceSymbol[] = [];
  const capturedByBlack: PieceSymbol[] = [];
  let adv = 0;
  const matVal: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

  for (const t of order) {
    const missingB = Math.max(0, startCounts[t] - curB[t]);
    const missingW = Math.max(0, startCounts[t] - curW[t]);
    for (let i = 0; i < missingB; i++) capturedByWhite.push(t);
    for (let i = 0; i < missingW; i++) capturedByBlack.push(t);
    adv += (curW[t] - curB[t]) * matVal[t];
  }

  return { capturedByWhite, capturedByBlack, advantage: adv };
}

let audioCtx: AudioContext | null = null;
function getChessAudio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

export function playChessSound(kind: 'move' | 'capture' | 'check' | 'castle' | 'gameover'): void {
  const ctx = getChessAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  if (kind === 'move') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.06);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.start(now);
    osc.stop(now + 0.08);
  } else if (kind === 'capture') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.11);
    gain.gain.setValueAtTime(0.19, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.start(now);
    osc.stop(now + 0.13);
  } else if (kind === 'castle') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.setValueAtTime(380, now + 0.06);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.start(now);
    osc.stop(now + 0.16);
  } else if (kind === 'check') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(490, now + 0.18);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.21);
  } else {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.setValueAtTime(554, now + 0.1);
    osc.frequency.setValueAtTime(659, now + 0.22);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.start(now);
    osc.stop(now + 0.46);
  }
}

export type PlayerSideChoice = Color | 'random';
