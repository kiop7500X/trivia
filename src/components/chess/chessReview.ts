import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import { PIECE_VALUES } from './chessEngine';

export type MoveClassification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface ClassificationMeta {
  id: MoveClassification;
  symbol: string;
  labelAr: string;
  labelEn: string;
  colorHex: string;
  badgeBg: string;
  textClass: string;
}

export const CLASSIFICATION_META: Record<MoveClassification, ClassificationMeta> = {
  brilliant: {
    id: 'brilliant',
    symbol: '!!',
    labelAr: 'بريليانت',
    labelEn: 'Brilliant',
    colorHex: '#1bada6',
    badgeBg: 'bg-[#1bada6] text-white',
    textClass: 'text-[#1bada6]',
  },
  great: {
    id: 'great',
    symbol: '!',
    labelAr: 'عظيمة',
    labelEn: 'Great',
    colorHex: '#5c8bb0',
    badgeBg: 'bg-[#5c8bb0] text-white',
    textClass: 'text-[#5c8bb0]',
  },
  best: {
    id: 'best',
    symbol: '★',
    labelAr: 'الأفضل',
    labelEn: 'Best',
    colorHex: '#81b64c',
    badgeBg: 'bg-[#81b64c] text-white',
    textClass: 'text-[#81b64c]',
  },
  excellent: {
    id: 'excellent',
    symbol: '✓',
    labelAr: 'ممتازة',
    labelEn: 'Excellent',
    colorHex: '#96bc4b',
    badgeBg: 'bg-[#96bc4b] text-white',
    textClass: 'text-[#96bc4b]',
  },
  good: {
    id: 'good',
    symbol: '✓',
    labelAr: 'جيدة',
    labelEn: 'Good',
    colorHex: '#95af7b',
    badgeBg: 'bg-[#7d9963] text-white',
    textClass: 'text-[#95af7b]',
  },
  book: {
    id: 'book',
    symbol: '📖',
    labelAr: 'افتتاحية',
    labelEn: 'Book',
    colorHex: '#a88865',
    badgeBg: 'bg-[#a88865] text-white',
    textClass: 'text-[#a88865]',
  },
  inaccuracy: {
    id: 'inaccuracy',
    symbol: '?!',
    labelAr: 'غير دقيقة',
    labelEn: 'Inaccuracy',
    colorHex: '#f7c631',
    badgeBg: 'bg-[#f7c631] text-slate-950',
    textClass: 'text-[#d9a816] dark:text-[#f7c631]',
  },
  mistake: {
    id: 'mistake',
    symbol: '?',
    labelAr: 'خطأ',
    labelEn: 'Mistake',
    colorHex: '#e58f2a',
    badgeBg: 'bg-[#e58f2a] text-white',
    textClass: 'text-[#e58f2a]',
  },
  blunder: {
    id: 'blunder',
    symbol: '??',
    labelAr: 'بلندر',
    labelEn: 'Blunder',
    colorHex: '#ca3431',
    badgeBg: 'bg-[#ca3431] text-white',
    textClass: 'text-[#ca3431]',
  },
};

export interface ReviewedMove {
  ply: number; // 1-based
  color: Color;
  san: string;
  from: Square;
  to: Square;
  fenBefore: string;
  fenAfter: string;
  evalBefore: number; // white perspective in centipawns (clamped for display)
  evalAfter: number; // white perspective in centipawns
  cpLoss: number;
  wpBefore: number; // mover's win probability before (0..100)
  wpAfter: number; // mover's win probability after (0..100)
  wpLoss: number;
  accuracy: number;
  classification: MoveClassification;
  bestMoveSan: string;
  bestFrom: Square;
  bestTo: Square;
  isMateBefore: number | null; // positive = white mates, negative = black mates
  isMateAfter: number | null;
  noteAr: string;
  noteEn: string;
}

export interface ReviewCounts {
  brilliant: number;
  great: number;
  best: number;
  excellent: number;
  good: number;
  book: number;
  inaccuracy: number;
  mistake: number;
  blunder: number;
}

export interface GameReviewResult {
  moves: ReviewedMove[];
  whiteAccuracy: number;
  blackAccuracy: number;
  whiteCounts: ReviewCounts;
  blackCounts: ReviewCounts;
  evalSeries: number[]; // length = moves.length + 1 (index 0 = start)
  fens: string[]; // length = moves.length + 1
}

function emptyCounts(): ReviewCounts {
  return {
    brilliant: 0,
    great: 0,
    best: 0,
    excellent: 0,
    good: 0,
    book: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };
}

// Piece-square tables matching our engine (white perspective)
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

const MATE_SCORE = 50000;

function evalStatic(game: Chess): number {
  if (game.isCheckmate()) {
    return game.turn() === 'w' ? -MATE_SCORE : MATE_SCORE;
  }
  if (game.isDraw() || game.isStalemate()) return 0;

  const board = game.board();
  let whiteScore = 0;
  let blackScore = 0;
  let whiteBishops = 0;
  let blackBishops = 0;
  let nonPawn = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const pc = board[r][c];
      if (!pc) continue;
      if (pc.type !== 'p' && pc.type !== 'k') nonPawn += PIECE_VALUES[pc.type];
      if (pc.type === 'b') {
        if (pc.color === 'w') whiteBishops++;
        else blackBishops++;
      }
    }
  }
  const endgame = nonPawn < 2600;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const pc = board[r][c];
      if (!pc) continue;
      const idx = pc.color === 'w' ? r * 8 + c : (7 - r) * 8 + c;
      let pst = 0;
      if (pc.type === 'p') pst = PST_P[idx];
      else if (pc.type === 'n') pst = PST_N[idx];
      else if (pc.type === 'b') pst = PST_B[idx];
      else if (pc.type === 'r') pst = PST_R[idx];
      else if (pc.type === 'q') pst = PST_Q[idx];
      else pst = endgame ? PST_K_END[idx] : PST_K_MID[idx];

      const total = PIECE_VALUES[pc.type] + pst;
      if (pc.color === 'w') whiteScore += total;
      else blackScore += total;
    }
  }
  if (whiteBishops >= 2) whiteScore += 35;
  if (blackBishops >= 2) blackScore += 35;

  return whiteScore - blackScore;
}

function orderMove(m: Move): number {
  let s = 0;
  if (m.captured) s += 10 * PIECE_VALUES[m.captured] - PIECE_VALUES[m.piece] + 1000;
  if (m.promotion) s += 850 + PIECE_VALUES[m.promotion];
  if (m.san.includes('#')) s += 9999;
  else if (m.san.includes('+')) s += 300;
  if (m.flags.includes('k') || m.flags.includes('q')) s += 160;
  if (m.to === 'd4' || m.to === 'e4' || m.to === 'd5' || m.to === 'e5') s += 40;
  return s;
}

function qSearch(
  game: Chess,
  alpha: number,
  beta: number,
  max: boolean,
  qDepth: number,
  deadline: number
): number {
  const stand = evalStatic(game);
  if (qDepth <= 0 || performance.now() > deadline) return stand;
  if (max) {
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
  } else {
    if (stand <= alpha) return alpha;
    if (stand < beta) beta = stand;
  }
  const caps = game
    .moves({ verbose: true })
    .filter((m) => m.captured || m.promotion)
    .sort((a, b) => orderMove(b) - orderMove(a));
  for (let i = 0; i < caps.length; i++) {
    game.move(caps[i]);
    const val = qSearch(game, alpha, beta, !max, qDepth - 1, deadline);
    game.undo();
    if (max) {
      if (val >= beta) return beta;
      if (val > alpha) alpha = val;
    } else {
      if (val <= alpha) return alpha;
      if (val < beta) beta = val;
    }
  }
  return max ? alpha : beta;
}

function searchAB(
  game: Chess,
  depth: number,
  alpha: number,
  beta: number,
  max: boolean,
  deadline: number
): number {
  if (game.isGameOver()) {
    const ev = evalStatic(game);
    return ev > 0 ? ev + depth : ev < 0 ? ev - depth : 0;
  }
  if (depth <= 0 || performance.now() > deadline) {
    return qSearch(game, alpha, beta, max, 2, deadline);
  }
  const moves = game.moves({ verbose: true });
  moves.sort((a, b) => orderMove(b) - orderMove(a));
  if (max) {
    let best = -Infinity;
    for (let i = 0; i < moves.length; i++) {
      game.move(moves[i]);
      const val = searchAB(game, depth - 1, alpha, beta, false, deadline);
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
    const val = searchAB(game, depth - 1, alpha, beta, true, deadline);
    game.undo();
    if (val < best) best = val;
    if (val < beta) beta = val;
    if (beta <= alpha) break;
  }
  return best;
}

export function cpToWinProb(cpWhite: number): number {
  if (cpWhite >= MATE_SCORE - 500) return 100;
  if (cpWhite <= -(MATE_SCORE - 500)) return 0;
  const clamped = Math.max(-2000, Math.min(2000, cpWhite));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

export function formatEvalLabel(cpWhite: number, mateIn?: number | null): string {
  if (mateIn !== undefined && mateIn !== null && mateIn !== 0) {
    return mateIn > 0 ? `M${mateIn}` : `-M${Math.abs(mateIn)}`;
  }
  if (Math.abs(cpWhite) >= MATE_SCORE - 500) {
    const plies = Math.max(1, Math.round(MATE_SCORE - Math.abs(cpWhite)));
    const moves = Math.ceil(plies / 2);
    return cpWhite > 0 ? `M${moves}` : `-M${moves}`;
  }
  const pawns = cpWhite / 100;
  if (Math.abs(pawns) < 0.05) return '0.0';
  return pawns > 0 ? `+${pawns.toFixed(1)}` : pawns.toFixed(1);
}

function scoreToMatePlies(score: number): number | null {
  if (Math.abs(score) >= MATE_SCORE - 500) {
    const plies = Math.max(1, Math.round(MATE_SCORE - Math.abs(score)));
    const moves = Math.ceil(plies / 2);
    return score > 0 ? moves : -moves;
  }
  return null;
}

function computeMaterialTotal(game: Chess, color: Color): number {
  const b = game.board();
  let sum = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const pc = b[r][c];
      if (pc && pc.color === color && pc.type !== 'k') {
        sum += PIECE_VALUES[pc.type];
      }
    }
  }
  return sum;
}

// Common opening SAN prefixes for Book move detection
const BOOK_SAN_OPENINGS = new Set([
  'e4', 'd4', 'c4', 'Nf3', 'g3', 'b3', 'f4',
  'e5', 'c5', 'e6', 'c6', 'd5', 'Nf6', 'Nc6', 'Nc3', 'Bc4', 'Bb5', 'Bd3', 'Bg5', 'Bf4',
  'd3', 'd6', 'g6', 'b6', 'Be7', 'Be2', 'Bb4', 'Bc5', 'Bg7', 'O-O', 'Nbd7', 'Nbd2',
  'exd5', 'cxd4', 'Nxd4', 'exd4', 'Nxe4', 'dxc4', 'Bxc4', 'Nxe5', 'Qxd4',
]);

function isSacrificeMove(gameBefore: Chess, move: Move, gameAfter: Chess): boolean {
  // Piece moved to a square attacked by a cheaper piece, OR captured a pawn/minor with a higher piece that can be recaptured
  const movedVal = PIECE_VALUES[move.piece];
  if (movedVal < 300) return false; // ignore pawn sacrifices for Brilliant threshold
  const capturedVal = move.captured ? PIECE_VALUES[move.captured] : 0;
  const oppColor: Color = move.color === 'w' ? 'b' : 'w';
  const replies = gameAfter.moves({ verbose: true });
  const recaptures = replies.filter((r) => r.to === move.to && r.captured);
  if (recaptures.length === 0) {
    // Also check if another valuable piece was left hanging
    const beforeMat = computeMaterialTotal(gameBefore, move.color);
    const maxLoss = replies.reduce((acc, r) => {
      if (!r.captured) return acc;
      const v = PIECE_VALUES[r.captured];
      return v > acc ? v : acc;
    }, 0);
    return maxLoss >= 300 && beforeMat >= 1200 && maxLoss > capturedVal + 100;
  }
  const cheapestAttacker = recaptures.reduce(
    (min, r) => Math.min(min, PIECE_VALUES[r.piece]),
    99999
  );
  // True sacrifice if enemy can take our higher-value piece and win material tactically if unprotected
  if (movedVal >= capturedVal + 180) {
    return cheapestAttacker <= movedVal || recaptures.length > 0;
  }
  // Check opponent captures of opp's pieces that remain possible
  const wasSafe = gameBefore.moves({ verbose: true }).some((m) => m.from === move.from);
  return wasSafe && movedVal >= 320 && capturedVal === 0 && recaptures.length > 0 && cheapestAttacker < movedVal;
}

function buildMoveNote(
  cls: MoveClassification,
  playedSan: string,
  bestSan: string,
  isMateAfter: number | null,
  mover: Color,
  cpLoss: number
): { noteAr: string; noteEn: string } {
  const moverWonMate = (mover === 'w' && (isMateAfter ?? 0) > 0) || (mover === 'b' && (isMateAfter ?? 0) < 0);
  if (moverWonMate && cls === 'best') {
    return {
      noteAr: `نقلة حاسمة (${playedSan})! تقود نحو كش مات محتوم.`,
      noteEn: `Decisive move (${playedSan})! Leads to forced checkmate.`,
    };
  }
  switch (cls) {
    case 'brilliant':
      return {
        noteAr: `تضحية عبقرية (${playedSan})! أربكت الخصم وحافظت على الأفضلية.`,
        noteEn: `Brilliant sacrifice (${playedSan})! Outcalculated the opponent.`,
      };
    case 'great':
      return {
        noteAr: `نقلة عظيمة (${playedSan})! كانت الخيار الوحيد القوي للحفاظ على التفوق.`,
        noteEn: `Great move (${playedSan})! The only strong option here.`,
      };
    case 'book':
      return {
        noteAr: `نقلة افتتاحية كلاسيكية (${playedSan}) ضمن الخطوط المعروفة.`,
        noteEn: `Classic opening book move (${playedSan}).`,
      };
    case 'best':
      return {
        noteAr: `أفضل نقلة ممكنة في الموقف (${playedSan})!`,
        noteEn: `The top engine choice in this position (${playedSan})!`,
      };
    case 'excellent':
      return {
        noteAr: `نقلة ممتازة (${playedSan}) قريبة جداً من الأفضل.`,
        noteEn: `Excellent move (${playedSan}), almost as strong as ${bestSan}.`,
      };
    case 'good':
      return {
        noteAr: `نقلة جيدة ومتماسكة (${playedSan}). الأفضل كان ${bestSan}.`,
        noteEn: `Solid move (${playedSan}). ${bestSan} was slightly sharper.`,
      };
    case 'inaccuracy':
      return {
        noteAr: `نقلة غير دقيقة (${playedSan}). أضاعت بعض التفوق — الأفضل كان ${bestSan}.`,
        noteEn: `Inaccuracy (${playedSan}). ${bestSan} was stronger.`,
      };
    case 'mistake':
      return {
        noteAr: `خطأ تكتيكي (${playedSan})! خسر تقريباً ${(cpLoss / 100).toFixed(1)} بيدق — الأفضل كان ${bestSan}.`,
        noteEn: `Mistake (${playedSan})! Cost ~${(cpLoss / 100).toFixed(1)} pawns — ${bestSan} was best.`,
      };
    case 'blunder':
      return {
        noteAr: `بلندر فادح (${playedSan})! قلَب الموقف لصالح الخصم — كان يجب لعب ${bestSan}.`,
        noteEn: `Blunder (${playedSan})! Swung the game heavily — ${bestSan} was needed.`,
      };
  }
}

/**
 * Analyzes all moves in a game asynchronously in small batches so the UI stays smooth
 * and can display a real-time progress bar (just like Chess.com Game Review).
 */
export async function analyzeChessGame(
  verboseMoves: Move[],
  onProgress?: (percent: number) => void
): Promise<GameReviewResult> {
  const replay = new Chess();
  const fens: string[] = [replay.fen()];
  const evalSeries: number[] = [evalStatic(replay)];
  const reviewed: ReviewedMove[] = [];
  const whiteCounts = emptyCounts();
  const blackCounts = emptyCounts();
  const whiteAccs: number[] = [];
  const blackAccs: number[] = [];

  const total = verboseMoves.length;

  for (let i = 0; i < total; i++) {
    // Yield to browser paint loop between moves
    await new Promise<void>((resolve) => window.setTimeout(resolve, 0));

    const move = verboseMoves[i];
    const fenBefore = replay.fen();
    const mover = replay.turn();
    const maximizing = mover === 'w';
    const legal = replay.moves({ verbose: true });
    legal.sort((a, b) => orderMove(b) - orderMove(a));

    const deadline = performance.now() + 95;
    const candidates: Array<{ m: Move; score: number }> = [];

    for (let j = 0; j < legal.length; j++) {
      const cand = legal[j];
      replay.move(cand);
      const s = searchAB(replay, 1, -Infinity, Infinity, !maximizing, deadline);
      replay.undo();
      candidates.push({ m: cand, score: s });
      if (performance.now() > deadline && j >= 8 && cand.san !== move.san) {
        // Ensure we always score the actually played move!
        if (!candidates.some((c) => c.m.from === move.from && c.m.to === move.to && c.m.promotion === move.promotion)) {
          continue;
        }
        break;
      }
    }

    // Make sure the actually played move is scored accurately
    let playedEntry = candidates.find(
      (c) => c.m.from === move.from && c.m.to === move.to && c.m.promotion === move.promotion
    );
    if (!playedEntry) {
      replay.move(move);
      const s = searchAB(replay, 1, -Infinity, Infinity, !maximizing, performance.now() + 35);
      replay.undo();
      playedEntry = { m: move, score: s };
      candidates.push(playedEntry);
    }

    candidates.sort((a, b) => (maximizing ? b.score - a.score : a.score - b.score));
    const bestEntry = candidates[0];
    const secondBest = candidates[1] ?? bestEntry;

    const evalBefore = bestEntry.score;
    const evalAfter = playedEntry.score;

    const wpBeforeWhite = cpToWinProb(evalBefore);
    const wpAfterWhite = cpToWinProb(evalAfter);
    const wpBefore = mover === 'w' ? wpBeforeWhite : 100 - wpBeforeWhite;
    const wpAfter = mover === 'w' ? wpAfterWhite : 100 - wpAfterWhite;
    const wpLoss = Math.max(0, wpBefore - wpAfter);

    const bestWpWhite = cpToWinProb(bestEntry.score);
    const secondWpWhite = cpToWinProb(secondBest.score);
    const gapToSecond = Math.abs(bestWpWhite - secondWpWhite);

    const cpLossRaw = maximizing ? evalBefore - evalAfter : evalAfter - evalBefore;
    const cpLoss = Math.max(0, Math.min(4000, cpLossRaw));

    const isMateBefore = scoreToMatePlies(evalBefore);
    const isMateAfter = scoreToMatePlies(evalAfter);

    // Execute the real move to inspect resulting position
    const gameBeforeClone = new Chess(fenBefore);
    const executed = replay.move(move);
    const fenAfter = replay.fen();

    // Accuracy per move using Chess.com's formula
    const acc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * wpLoss) - 3.1669));
    const isBestPlayed =
      executed.from === bestEntry.m.from &&
      executed.to === bestEntry.m.to &&
      (executed.promotion ?? undefined) === (bestEntry.m.promotion ?? undefined);

    let classification: MoveClassification;
    const isOpeningBook =
      i < 8 && wpLoss <= 4.5 && BOOK_SAN_OPENINGS.has(move.san.replace(/[+#]/g, ''));

    const oppHasMateNow =
      (mover === 'w' && isMateAfter !== null && isMateAfter < 0) ||
      (mover === 'b' && isMateAfter !== null && isMateAfter > 0);
    const hadMateBefore =
      (mover === 'w' && isMateBefore !== null && isMateBefore > 0) ||
      (mover === 'b' && isMateBefore !== null && isMateBefore < 0);

    if (executed.san.includes('#')) {
      classification = 'best';
    } else if (isOpeningBook) {
      classification = 'book';
    } else if (oppHasMateNow && !(mover === 'w' && (isMateBefore ?? 0) < 0) && !(mover === 'b' && (isMateBefore ?? 0) > 0)) {
      classification = 'blunder';
    } else if (
      wpLoss <= 2.2 &&
      isSacrificeMove(gameBeforeClone, executed, replay) &&
      wpAfter >= 46
    ) {
      classification = 'brilliant';
    } else if (isBestPlayed && gapToSecond >= 11 && wpAfter >= 40 && i >= 6) {
      classification = 'great';
    } else if (isBestPlayed || wpLoss <= 1.2) {
      classification = 'best';
    } else if (wpLoss <= 3.8 && !(hadMateBefore && !isMateAfter)) {
      classification = 'excellent';
    } else if (wpLoss <= 7.8) {
      classification = 'good';
    } else if (wpLoss <= 14.5) {
      classification = 'inaccuracy';
    } else if (wpLoss <= 24.5) {
      classification = 'mistake';
    } else {
      classification = 'blunder';
    }

    const { noteAr, noteEn } = buildMoveNote(
      classification,
      executed.san,
      bestEntry.m.san,
      isMateAfter,
      mover,
      cpLoss
    );

    if (mover === 'w') {
      whiteCounts[classification] += 1;
      whiteAccs.push(classification === 'book' ? 100 : acc);
    } else {
      blackCounts[classification] += 1;
      blackAccs.push(classification === 'book' ? 100 : acc);
    }

    fens.push(fenAfter);
    evalSeries.push(Math.max(-1200, Math.min(1200, evalAfter)));
    reviewed.push({
      ply: i + 1,
      color: mover,
      san: executed.san,
      from: executed.from,
      to: executed.to,
      fenBefore,
      fenAfter,
      evalBefore,
      evalAfter,
      cpLoss,
      wpBefore,
      wpAfter,
      wpLoss,
      accuracy: Math.round(acc * 10) / 10,
      classification,
      bestMoveSan: bestEntry.m.san,
      bestFrom: bestEntry.m.from,
      bestTo: bestEntry.m.to,
      isMateBefore,
      isMateAfter,
      noteAr,
      noteEn,
    });

    onProgress?.(Math.round(((i + 1) / total) * 100));
  }

  const avg = (arr: number[]) =>
    arr.length === 0 ? 0 : Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10;

  return {
    moves: reviewed,
    whiteAccuracy: avg(whiteAccs),
    blackAccuracy: avg(blackAccs),
    whiteCounts,
    blackCounts,
    evalSeries,
    fens,
  };
}
