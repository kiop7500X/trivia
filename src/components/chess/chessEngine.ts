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
    return { labelAr: 'لاعب نادي', labelEn: 'Strong Casual', colorClass: 'text-sky-600 dark:text-sky-400' };
  }
  if (elo <= 1600) {
    return { labelAr: 'تكتيكي قوي', labelEn: 'Club Fighter', colorClass: 'text-amber-600 dark:text-amber-400' };
  }
  if (elo <= 2000) {
    return { labelAr: 'خبير شرس', labelEn: 'Fierce Expert', colorClass: 'text-orange-600 dark:text-orange-400' };
  }
  if (elo <= 2400) {
    return { labelAr: 'أستاذ دولي', labelEn: 'Master', colorClass: 'text-rose-600 dark:text-rose-400' };
  }
  if (elo <= 2800) {
    return { labelAr: 'غراند ماستر', labelEn: 'Grandmaster', colorClass: 'text-purple-600 dark:text-purple-400' };
  }
  return { labelAr: 'وحش الشطرنج', labelEn: 'Apex Engine', colorClass: 'text-fuchsia-600 dark:text-fuchsia-400' };
}

export const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 325,
  b: 340,
  r: 500,
  q: 940,
  k: 20000,
};

// Piece codes for fast Int8Array(64) internal engine
// 0 empty, 1..6 white (P,N,B,R,Q,K), -1..-6 black
const P_VAL = [0, 100, 325, 340, 500, 940, 20000];

const PST_P_MID = [
  0, 0, 0, 0, 0, 0, 0, 0,
  55, 55, 55, 62, 62, 55, 55, 55,
  12, 16, 26, 36, 36, 26, 16, 12,
  6, 8, 16, 32, 32, 16, 8, 6,
  0, 2, 8, 28, 28, 8, 2, 0,
  6, -4, -8, 4, 4, -8, -4, 6,
  6, 10, 10, -24, -24, 10, 10, 6,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const PST_P_END = [
  0, 0, 0, 0, 0, 0, 0, 0,
  90, 90, 90, 90, 90, 90, 90, 90,
  55, 55, 55, 55, 55, 55, 55, 55,
  32, 32, 32, 32, 32, 32, 32, 32,
  16, 16, 16, 16, 16, 16, 16, 16,
  6, 6, 6, 6, 6, 6, 6, 6,
  0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const PST_N = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 6, 6, 0, -20, -40,
  -30, 8, 18, 24, 24, 18, 8, -30,
  -30, 8, 22, 28, 28, 22, 8, -30,
  -30, 10, 22, 28, 28, 22, 10, -30,
  -30, 8, 16, 22, 22, 16, 8, -30,
  -40, -20, 0, 6, 6, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const PST_B = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 6, 0, 0, 0, 0, 6, -10,
  -10, 4, 10, 14, 14, 10, 4, -10,
  -10, 10, 12, 16, 16, 12, 10, -10,
  -10, 4, 14, 16, 16, 14, 4, -10,
  -10, 12, 12, 12, 12, 12, 12, -10,
  -10, 10, 2, 2, 2, 2, 10, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

const PST_R = [
  0, 0, 2, 8, 8, 2, 0, 0,
  14, 20, 20, 20, 20, 20, 20, 14,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  0, 0, 8, 14, 14, 8, 0, 0,
];

const PST_Q = [
  -20, -10, -10, -4, -4, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 6, 6, 6, 6, 0, -10,
  -4, 0, 6, 6, 6, 6, 0, -4,
  0, 0, 6, 6, 6, 6, 0, -4,
  -10, 6, 6, 6, 6, 6, 0, -10,
  -10, 0, 6, 0, 0, 0, 0, -10,
  -20, -10, -10, -4, -4, -10, -10, -20,
];

const PST_K_MID = [
  -40, -50, -50, -60, -60, -50, -50, -40,
  -40, -50, -50, -60, -60, -50, -50, -40,
  -35, -45, -45, -55, -55, -45, -45, -35,
  -30, -35, -35, -45, -45, -35, -35, -30,
  -20, -25, -25, -35, -35, -25, -25, -20,
  -8, -16, -18, -18, -18, -18, -16, -8,
  20, 22, 2, -8, -8, 2, 22, 20,
  22, 36, 16, -6, -6, 16, 36, 22,
];

const PST_K_END = [
  -50, -35, -25, -15, -15, -25, -35, -50,
  -30, -15, 0, 10, 10, 0, -15, -30,
  -25, -5, 22, 34, 34, 22, -5, -25,
  -25, -5, 34, 46, 46, 34, -5, -25,
  -25, -5, 34, 46, 46, 34, -5, -25,
  -25, -5, 22, 34, 34, 22, -5, -25,
  -30, -20, 0, 10, 10, 0, -20, -30,
  -50, -35, -25, -15, -15, -25, -35, -50,
];

const PASSED_W = [0, 130, 78, 46, 26, 14, 6, 0];
const PASSED_B = [0, 6, 14, 26, 46, 78, 130, 0];

// Curated Grandmaster Opening Book
const OPENING_BOOK: Record<string, string[]> = {
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -': ['e4', 'd4', 'Nf3', 'c4'],
  'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq -': ['e5', 'c5', 'e6', 'c6'],
  'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq -': ['d5', 'Nf6'],
  'rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR b KQkq -': ['e5', 'Nf6', 'c5'],
  'rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R b KQkq -': ['d5', 'Nf6'],
  'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -': ['Nf3'],
  'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq -': ['Nc6', 'Nf6'],
  'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -': ['Bb5', 'Bc4', 'd4'],
  'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq -': ['Bc5', 'Nf6'],
  'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq -': ['a6', 'Nf6'],
  'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq -': ['c3', 'd3', 'O-O'],
  'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R b KQkq -': ['Nf6'],
  'r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq -': ['exd4'],
  'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -': ['Nf3'],
  'rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq -': ['d6', 'Nc6', 'e6'],
  'rnbqkbnr/pp2pppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -': ['d4'],
  'r1bqkbnr/pp1ppppp/2n5/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -': ['d4', 'Bb5'],
  'rnbqkbnr/pppp1ppp/4p3/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -': ['d4'],
  'rnbqkbnr/pppp1ppp/4p3/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq -': ['d5'],
  'rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -': ['d4'],
  'rnbqkbnr/pp1ppppp/2p5/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq -': ['d5'],
  'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq -': ['c4', 'Nf3', 'Bf4'],
  'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq -': ['e6', 'c6'],
  'rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq -': ['c4', 'Nf3', 'Bf4'],
  'rnbqkb1r/pppppppp/5n2/8/2PP4/8/PP2PPPP/RNBQKBNR b KQkq -': ['e6', 'g6'],
  'rnbqkb1r/pppppp1p/5np1/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq -': ['Nc3'],
};

const FILES = 'abcdefgh';
const RANKS = '87654321';

function fenPosKey(fen: string): string {
  const parts = fen.split(' ');
  return `${parts[0]} ${parts[1]} ${parts[2]} ${parts[3]}`;
}

// =====================================================================
// ULTRA-FAST INTERNAL 8×8 ENGINE (~100x faster than chess.js recursion!)
// =====================================================================
const KNIGHT_DIRS = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
];
const KING_DIRS = [
  [-1, -1], [-1, 0], [-1, 1], [0, -1],
  [0, 1], [1, -1], [1, 0], [1, 1],
];
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

// Fast deterministic 32-bit PRNG for Zobrist hashing
function makeRandTable(count: number): Int32Array {
  const arr = new Int32Array(count);
  let seed = 0x12345678;
  for (let i = 0; i < count; i++) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    arr[i] = seed | 0;
  }
  return arr;
}
const Z_PIECE = makeRandTable(13 * 64);
const Z_SIDE = 0x5bd1e995 | 0;
const Z_CASTLE = makeRandTable(16);
const Z_EP = makeRandTable(65); // 64 = none

// Move encoding packed into 1 integer:
// from (6 bits) | to (6 bits << 6) | promo (3 bits << 12: 0=none,2=n,3=b,4=r,5=q) | flags (3 bits << 15: 1=ep, 2=castle)
const FLAG_EP = 1;
const FLAG_CASTLE = 2;

function packMove(from: number, to: number, promo = 0, flag = 0): number {
  return (from & 63) | ((to & 63) << 6) | ((promo & 7) << 12) | ((flag & 7) << 15);
}

interface FastBoard {
  sq: Int8Array; // 64 squares
  side: number; // 1 white, -1 black
  castle: number; // 1=WK,2=WQ,4=BK,8=BQ
  ep: number; // -1 or 0..63
  wk: number;
  bk: number;
  hash: number;
}

function parseFen(fen: string): FastBoard {
  const parts = fen.split(' ');
  const sq = new Int8Array(64);
  const rows = parts[0].split('/');
  let wk = 60;
  let bk = 4;
  let hash = 0;
  const charMap: Record<string, number> = {
    P: 1, N: 2, B: 3, R: 4, Q: 5, K: 6,
    p: -1, n: -2, b: -3, r: -4, q: -5, k: -6,
  };
  for (let r = 0; r < 8; r++) {
    let c = 0;
    for (let i = 0; i < rows[r].length; i++) {
      const ch = rows[r][i];
      if (ch >= '1' && ch <= '8') {
        c += Number(ch);
      } else {
        const p = charMap[ch] ?? 0;
        const idx = r * 8 + c;
        sq[idx] = p;
        if (p === 6) wk = idx;
        else if (p === -6) bk = idx;
        hash ^= Z_PIECE[(p + 6) * 64 + idx];
        c++;
      }
    }
  }
  const side = parts[1] === 'b' ? -1 : 1;
  if (side === -1) hash ^= Z_SIDE;
  let castle = 0;
  const cStr = parts[2] ?? '-';
  if (cStr.includes('K')) castle |= 1;
  if (cStr.includes('Q')) castle |= 2;
  if (cStr.includes('k')) castle |= 4;
  if (cStr.includes('q')) castle |= 8;
  hash ^= Z_CASTLE[castle];
  let ep = -1;
  const epStr = parts[3] ?? '-';
  if (epStr.length === 2) {
    const f = FILES.indexOf(epStr[0]);
    const rk = RANKS.indexOf(epStr[1]);
    if (f >= 0 && rk >= 0) ep = rk * 8 + f;
  }
  hash ^= Z_EP[ep === -1 ? 64 : ep];
  return { sq, side, castle, ep, wk, bk, hash };
}

function isAttacked(b: FastBoard, sqIdx: number, bySide: number): boolean {
  const s = b.sq;
  const r = sqIdx >> 3;
  const c = sqIdx & 7;

  // Pawn attacks
  const pr = bySide === 1 ? r + 1 : r - 1;
  if (pr >= 0 && pr < 8) {
    if (c > 0 && s[pr * 8 + c - 1] === bySide) return true;
    if (c < 7 && s[pr * 8 + c + 1] === bySide) return true;
  }

  // Knight attacks
  const kn = bySide * 2;
  for (let i = 0; i < 8; i++) {
    const nr = r + KNIGHT_DIRS[i][0];
    const nc = c + KNIGHT_DIRS[i][1];
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && s[nr * 8 + nc] === kn) return true;
  }

  // King attacks
  const kg = bySide * 6;
  for (let i = 0; i < 8; i++) {
    const kr = r + KING_DIRS[i][0];
    const kc = c + KING_DIRS[i][1];
    if (kr >= 0 && kr < 8 && kc >= 0 && kc < 8 && s[kr * 8 + kc] === kg) return true;
  }

  // Diagonal sliders (B, Q)
  const bi = bySide * 3;
  const qu = bySide * 5;
  for (let i = 0; i < 4; i++) {
    const dr = BISHOP_DIRS[i][0];
    const dc = BISHOP_DIRS[i][1];
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = s[nr * 8 + nc];
      if (p !== 0) {
        if (p === bi || p === qu) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  // Orthogonal sliders (R, Q)
  const rk = bySide * 4;
  for (let i = 0; i < 4; i++) {
    const dr = ROOK_DIRS[i][0];
    const dc = ROOK_DIRS[i][1];
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = s[nr * 8 + nc];
      if (p !== 0) {
        if (p === rk || p === qu) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

function genPseudoMoves(b: FastBoard, capturesOnly: boolean, out: number[]): number {
  let n = 0;
  const s = b.sq;
  const side = b.side;
  const enemy = -side;

  for (let i = 0; i < 64; i++) {
    const p = s[i];
    if (p === 0 || (side === 1 ? p < 0 : p > 0)) continue;
    const type = p > 0 ? p : -p;
    const r = i >> 3;
    const c = i & 7;

    if (type === 1) {
      // Pawn
      const dir = side === 1 ? -1 : 1;
      const startRow = side === 1 ? 6 : 1;
      const promoRow = side === 1 ? 0 : 7;
      const nr = r + dir;
      if (nr >= 0 && nr < 8) {
        // Pushes
        const fIdx = nr * 8 + c;
        if (s[fIdx] === 0) {
          if (nr === promoRow) {
            out[n++] = packMove(i, fIdx, 5);
            if (!capturesOnly) {
              out[n++] = packMove(i, fIdx, 4);
              out[n++] = packMove(i, fIdx, 3);
              out[n++] = packMove(i, fIdx, 2);
            }
          } else if (!capturesOnly) {
            out[n++] = packMove(i, fIdx);
            if (r === startRow) {
              const f2 = (r + dir * 2) * 8 + c;
              if (s[f2] === 0) out[n++] = packMove(i, f2);
            }
          }
        }
        // Captures
        for (let dc = -1; dc <= 1; dc += 2) {
          const nc = c + dc;
          if (nc < 0 || nc > 7) continue;
          const tIdx = nr * 8 + nc;
          const tp = s[tIdx];
          if (tp !== 0 && (side === 1 ? tp < 0 : tp > 0)) {
            if (nr === promoRow) {
              out[n++] = packMove(i, tIdx, 5);
              if (!capturesOnly) {
                out[n++] = packMove(i, tIdx, 2);
              }
            } else {
              out[n++] = packMove(i, tIdx);
            }
          } else if (tIdx === b.ep) {
            out[n++] = packMove(i, tIdx, 0, FLAG_EP);
          }
        }
      }
    } else if (type === 2) {
      for (let d = 0; d < 8; d++) {
        const nr = r + KNIGHT_DIRS[d][0];
        const nc = c + KNIGHT_DIRS[d][1];
        if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
        const tIdx = nr * 8 + nc;
        const tp = s[tIdx];
        if (tp === 0) {
          if (!capturesOnly) out[n++] = packMove(i, tIdx);
        } else if (side === 1 ? tp < 0 : tp > 0) {
          out[n++] = packMove(i, tIdx);
        }
      }
    } else if (type === 3 || type === 4 || type === 5) {
      const dirs =
        type === 3 ? BISHOP_DIRS : type === 4 ? ROOK_DIRS : KING_DIRS;
      for (let d = 0; d < dirs.length; d++) {
        const dr = dirs[d][0];
        const dc = dirs[d][1];
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const tIdx = nr * 8 + nc;
          const tp = s[tIdx];
          if (tp === 0) {
            if (!capturesOnly) out[n++] = packMove(i, tIdx);
          } else {
            if (side === 1 ? tp < 0 : tp > 0) out[n++] = packMove(i, tIdx);
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    } else if (type === 6) {
      for (let d = 0; d < 8; d++) {
        const nr = r + KING_DIRS[d][0];
        const nc = c + KING_DIRS[d][1];
        if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
        const tIdx = nr * 8 + nc;
        const tp = s[tIdx];
        if (tp === 0) {
          if (!capturesOnly) out[n++] = packMove(i, tIdx);
        } else if (side === 1 ? tp < 0 : tp > 0) {
          out[n++] = packMove(i, tIdx);
        }
      }
      // Castling
      if (!capturesOnly) {
        if (side === 1 && i === 60) {
          if (
            (b.castle & 1) &&
            s[61] === 0 && s[62] === 0 && s[63] === 4 &&
            !isAttacked(b, 60, enemy) && !isAttacked(b, 61, enemy) && !isAttacked(b, 62, enemy)
          ) {
            out[n++] = packMove(60, 62, 0, FLAG_CASTLE);
          }
          if (
            (b.castle & 2) &&
            s[59] === 0 && s[58] === 0 && s[57] === 0 && s[56] === 4 &&
            !isAttacked(b, 60, enemy) && !isAttacked(b, 59, enemy) && !isAttacked(b, 58, enemy)
          ) {
            out[n++] = packMove(60, 58, 0, FLAG_CASTLE);
          }
        } else if (side === -1 && i === 4) {
          if (
            (b.castle & 4) &&
            s[5] === 0 && s[6] === 0 && s[7] === -4 &&
            !isAttacked(b, 4, enemy) && !isAttacked(b, 5, enemy) && !isAttacked(b, 6, enemy)
          ) {
            out[n++] = packMove(4, 6, 0, FLAG_CASTLE);
          }
          if (
            (b.castle & 8) &&
            s[3] === 0 && s[2] === 0 && s[1] === 0 && s[0] === -4 &&
            !isAttacked(b, 4, enemy) && !isAttacked(b, 3, enemy) && !isAttacked(b, 2, enemy)
          ) {
            out[n++] = packMove(4, 2, 0, FLAG_CASTLE);
          }
        }
      }
    }
  }
  return n;
}

interface UndoInfo {
  captured: number;
  castle: number;
  ep: number;
  wk: number;
  bk: number;
  hash: number;
  epCapSq: number;
}

function makeMove(b: FastBoard, mv: number, undo: UndoInfo): boolean {
  const from = mv & 63;
  const to = (mv >> 6) & 63;
  const promo = (mv >> 12) & 7;
  const flag = (mv >> 15) & 7;
  const s = b.sq;
  const p = s[from];
  const side = b.side;

  undo.captured = s[to];
  undo.castle = b.castle;
  undo.ep = b.ep;
  undo.wk = b.wk;
  undo.bk = b.bk;
  undo.hash = b.hash;
  undo.epCapSq = -1;

  let h = b.hash;
  h ^= Z_EP[b.ep === -1 ? 64 : b.ep];
  h ^= Z_CASTLE[b.castle];

  // Remove moving piece from origin
  h ^= Z_PIECE[(p + 6) * 64 + from];
  s[from] = 0;

  if (flag === FLAG_EP) {
    const capSq = side === 1 ? to + 8 : to - 8;
    const capP = s[capSq];
    undo.epCapSq = capSq;
    undo.captured = capP;
    h ^= Z_PIECE[(capP + 6) * 64 + capSq];
    s[capSq] = 0;
  } else if (undo.captured !== 0) {
    h ^= Z_PIECE[(undo.captured + 6) * 64 + to];
  }

  const placed = promo !== 0 ? promo * side : p;
  s[to] = placed;
  h ^= Z_PIECE[(placed + 6) * 64 + to];

  if (p === 6) b.wk = to;
  else if (p === -6) b.bk = to;

  if (flag === FLAG_CASTLE) {
    if (to === 62) {
      h ^= Z_PIECE[(4 + 6) * 64 + 63] ^ Z_PIECE[(4 + 6) * 64 + 61];
      s[63] = 0;
      s[61] = 4;
    } else if (to === 58) {
      h ^= Z_PIECE[(4 + 6) * 64 + 56] ^ Z_PIECE[(4 + 6) * 64 + 59];
      s[56] = 0;
      s[59] = 4;
    } else if (to === 6) {
      h ^= Z_PIECE[(-4 + 6) * 64 + 7] ^ Z_PIECE[(-4 + 6) * 64 + 5];
      s[7] = 0;
      s[5] = -4;
    } else if (to === 2) {
      h ^= Z_PIECE[(-4 + 6) * 64 + 0] ^ Z_PIECE[(-4 + 6) * 64 + 3];
      s[0] = 0;
      s[3] = -4;
    }
  }

  // Update castling rights
  if (from === 60 || to === 60) b.castle &= ~3;
  if (from === 4 || to === 4) b.castle &= ~12;
  if (from === 63 || to === 63) b.castle &= ~1;
  if (from === 56 || to === 56) b.castle &= ~2;
  if (from === 7 || to === 7) b.castle &= ~4;
  if (from === 0 || to === 0) b.castle &= ~8;

  // En passant target
  if ((p === 1 || p === -1) && Math.abs(to - from) === 16) {
    b.ep = (from + to) >> 1;
  } else {
    b.ep = -1;
  }

  h ^= Z_CASTLE[b.castle];
  h ^= Z_EP[b.ep === -1 ? 64 : b.ep];
  h ^= Z_SIDE;
  b.hash = h;
  b.side = -side;

  // Check if own king is left in check (illegal move!)
  const ownKing = side === 1 ? b.wk : b.bk;
  if (isAttacked(b, ownKing, -side)) {
    unmakeMove(b, mv, undo);
    return false;
  }
  return true;
}

function unmakeMove(b: FastBoard, mv: number, undo: UndoInfo): void {
  const from = mv & 63;
  const to = (mv >> 6) & 63;
  const promo = (mv >> 12) & 7;
  const flag = (mv >> 15) & 7;
  const s = b.sq;
  const prevSide = -b.side;

  b.side = prevSide;
  b.castle = undo.castle;
  b.ep = undo.ep;
  b.wk = undo.wk;
  b.bk = undo.bk;
  b.hash = undo.hash;

  const moved = promo !== 0 ? prevSide : s[to];
  s[from] = moved;
  if (flag === FLAG_EP) {
    s[to] = 0;
    s[undo.epCapSq] = undo.captured;
  } else {
    s[to] = undo.captured;
  }

  if (flag === FLAG_CASTLE) {
    if (to === 62) {
      s[63] = 4;
      s[61] = 0;
    } else if (to === 58) {
      s[56] = 4;
      s[59] = 0;
    } else if (to === 6) {
      s[7] = -4;
      s[5] = 0;
    } else if (to === 2) {
      s[0] = -4;
      s[3] = 0;
    }
  }
}

// Fast rich evaluation from current side-to-move perspective
function evalFast(b: FastBoard): number {
  const s = b.sq;
  let wScore = 0;
  let bScore = 0;
  let wBishops = 0;
  let bBishops = 0;
  let nonPawn = 0;
  const wPFile = new Int8Array(8);
  const bPFile = new Int8Array(8);
  const wMinR = new Int8Array(8).fill(-1);
  const bMaxR = new Int8Array(8).fill(8);

  for (let i = 0; i < 64; i++) {
    const p = s[i];
    if (p === 0) continue;
    const t = p > 0 ? p : -p;
    if (t === 1) {
      const r = i >> 3;
      const c = i & 7;
      if (p > 0) {
        wPFile[c]++;
        if (r > wMinR[c]) wMinR[c] = r;
      } else {
        bPFile[c]++;
        if (r < bMaxR[c]) bMaxR[c] = r;
      }
    } else if (t !== 6) {
      nonPawn += P_VAL[t];
      if (t === 3) {
        if (p > 0) wBishops++;
        else bBishops++;
      }
    }
  }

  const endgame = nonPawn < 2600;
  const opening = nonPawn > 5400;

  for (let i = 0; i < 64; i++) {
    const p = s[i];
    if (p === 0) continue;
    const isW = p > 0;
    const t = isW ? p : -p;
    const r = i >> 3;
    const c = i & 7;
    const idx = isW ? i : ((7 - r) << 3) + c;
    let pst = 0;

    if (t === 1) {
      pst = endgame ? PST_P_END[idx] : PST_P_MID[idx];
      let passed = true;
      if (isW) {
        for (let fc = c > 0 ? c - 1 : 0; fc <= (c < 7 ? c + 1 : 7); fc++) {
          if (bMaxR[fc] < r) {
            passed = false;
            break;
          }
        }
        if (passed) pst += PASSED_W[r];
      } else {
        for (let fc = c > 0 ? c - 1 : 0; fc <= (c < 7 ? c + 1 : 7); fc++) {
          if (wMinR[fc] > r) {
            passed = false;
            break;
          }
        }
        if (passed) pst += PASSED_B[r];
      }
    } else if (t === 2) {
      pst = PST_N[idx];
      if (isW && r >= 2 && r <= 4 && c >= 2 && c <= 5) {
        if ((c > 0 && s[(r + 1) * 8 + c - 1] === 1) || (c < 7 && s[(r + 1) * 8 + c + 1] === 1)) pst += 20;
      } else if (!isW && r >= 3 && r <= 5 && c >= 2 && c <= 5) {
        if ((c > 0 && s[(r - 1) * 8 + c - 1] === -1) || (c < 7 && s[(r - 1) * 8 + c + 1] === -1)) pst += 20;
      }
      if (opening && ((isW && r === 7 && (c === 1 || c === 6)) || (!isW && r === 0 && (c === 1 || c === 6)))) pst -= 15;
    } else if (t === 3) {
      pst = PST_B[idx];
      if (opening && ((isW && r === 7 && (c === 2 || c === 5)) || (!isW && r === 0 && (c === 2 || c === 5)))) pst -= 12;
    } else if (t === 4) {
      pst = PST_R[idx];
      const ownP = isW ? wPFile[c] : bPFile[c];
      const oppP = isW ? bPFile[c] : wPFile[c];
      if (ownP === 0) pst += oppP === 0 ? 25 : 13;
      if ((isW && r === 1) || (!isW && r === 6)) pst += 22;
    } else if (t === 5) {
      pst = PST_Q[idx];
    } else {
      pst = endgame ? PST_K_END[idx] : PST_K_MID[idx];
    }

    const total = P_VAL[t] + pst;
    if (isW) wScore += total;
    else bScore += total;
  }

  if (wBishops >= 2) wScore += 45;
  if (bBishops >= 2) bScore += 45;

  // Pawn structure penalties
  for (let c = 0; c < 8; c++) {
    if (wPFile[c] > 1) wScore -= (wPFile[c] - 1) * 18;
    if (bPFile[c] > 1) bScore -= (bPFile[c] - 1) * 18;
    if (wPFile[c] > 0 && !((c > 0 && wPFile[c - 1] > 0) || (c < 7 && wPFile[c + 1] > 0))) wScore -= 15;
    if (bPFile[c] > 0 && !((c > 0 && bPFile[c - 1] > 0) || (c < 7 && bPFile[c + 1] > 0))) bScore -= 15;
  }

  // King safety pawn shield
  if (!endgame) {
    const wkr = b.wk >> 3;
    const wkc = b.wk & 7;
    if (wkr >= 6 && (wkc <= 2 || wkc >= 5)) {
      for (let fc = Math.max(0, wkc - 1); fc <= Math.min(7, wkc + 1); fc++) {
        if (s[48 + fc] === 1) wScore += 20;
        else if (s[40 + fc] === 1) wScore += 12;
      }
    }
    const bkr = b.bk >> 3;
    const bkc = b.bk & 7;
    if (bkr <= 1 && (bkc <= 2 || bkc >= 5)) {
      for (let fc = Math.max(0, bkc - 1); fc <= Math.min(7, bkc + 1); fc++) {
        if (s[8 + fc] === -1) bScore += 20;
        else if (s[16 + fc] === -1) bScore += 12;
      }
    }
  }

  const diff = wScore - bScore;
  return b.side === 1 ? diff : -diff;
}

const TT_EXACT = 0;
const TT_LOWER = 1;
const TT_UPPER = 2;

const TT_SIZE = 1 << 17; // 131,072 entries
const TT_MASK = TT_SIZE - 1;

interface FastSearchCtx {
  ttHash: Int32Array;
  ttDepth: Int8Array;
  ttFlag: Int8Array;
  ttScore: Int32Array;
  ttMove: Int32Array;
  killers: Int32Array; // 32 * 2
  history: Int32Array; // 64 * 64
  moveBufs: number[][];
  undoBufs: UndoInfo[];
  deadline: number;
  aborted: boolean;
  nodes: number;
  maxQDepth: number;
  allowNullMove: boolean;
}

function makeUndo(): UndoInfo {
  return { captured: 0, castle: 0, ep: -1, wk: 60, bk: 4, hash: 0, epCapSq: -1 };
}

function createSearchCtx(deadline: number, maxQDepth: number, allowNullMove: boolean): FastSearchCtx {
  return {
    ttHash: new Int32Array(TT_SIZE),
    ttDepth: new Int8Array(TT_SIZE).fill(-1),
    ttFlag: new Int8Array(TT_SIZE),
    ttScore: new Int32Array(TT_SIZE),
    ttMove: new Int32Array(TT_SIZE),
    killers: new Int32Array(64),
    history: new Int32Array(4096),
    moveBufs: Array.from({ length: 28 }, () => new Array<number>(128)),
    undoBufs: Array.from({ length: 28 }, makeUndo),
    deadline,
    aborted: false,
    nodes: 0,
    maxQDepth,
    allowNullMove,
  };
}

function scoreMoveFast(b: FastBoard, mv: number, ttMv: number, ply: number, ctx: FastSearchCtx): number {
  if (mv === ttMv) return 1000000;
  const from = mv & 63;
  const to = (mv >> 6) & 63;
  const promo = (mv >> 12) & 7;
  const flag = (mv >> 15) & 7;
  const s = b.sq;
  let score = 0;

  if (flag === FLAG_EP) {
    score = 100100;
  } else if (s[to] !== 0) {
    const victim = Math.abs(s[to]);
    const attacker = Math.abs(s[from]);
    score = 100000 + P_VAL[victim] * 10 - P_VAL[attacker];
  }
  if (promo !== 0) score += 90000 + P_VAL[promo];
  if (score === 0) {
    const kBase = (ply & 31) << 1;
    if (mv === ctx.killers[kBase]) score = 80000;
    else if (mv === ctx.killers[kBase + 1]) score = 75000;
    else if (flag === FLAG_CASTLE) score = 60000;
    else score = Math.min(50000, ctx.history[(from << 6) | to]);
  }
  return score;
}

function sortMovesInPlace(b: FastBoard, moves: number[], count: number, ttMv: number, ply: number, ctx: FastSearchCtx, scores: Int32Array) {
  for (let i = 0; i < count; i++) {
    scores[i] = scoreMoveFast(b, moves[i], ttMv, ply, ctx);
  }
  // Insertion sort is blazingly fast for ~30 moves
  for (let i = 1; i < count; i++) {
    const mv = moves[i];
    const sc = scores[i];
    let j = i - 1;
    while (j >= 0 && scores[j] < sc) {
      moves[j + 1] = moves[j];
      scores[j + 1] = scores[j];
      j--;
    }
    moves[j + 1] = mv;
    scores[j + 1] = sc;
  }
}

const SCORE_BUFS = Array.from({ length: 28 }, () => new Int32Array(128));

function qSearchFast(b: FastBoard, alpha: number, beta: number, ply: number, qLeft: number, ctx: FastSearchCtx): number {
  ctx.nodes++;
  if ((ctx.nodes & 2047) === 0 && performance.now() > ctx.deadline) {
    ctx.aborted = true;
    return 0;
  }

  const standPat = evalFast(b);
  if (qLeft <= 0 || ply >= 26) return standPat;
  if (standPat >= beta) return beta;
  if (standPat > alpha) alpha = standPat;

  // Big delta pruning
  if (standPat < alpha - 1020) return alpha;

  const moves = ctx.moveBufs[ply];
  const undo = ctx.undoBufs[ply];
  const count = genPseudoMoves(b, true, moves);
  if (count === 0) return standPat;

  sortMovesInPlace(b, moves, count, 0, ply, ctx, SCORE_BUFS[ply]);

  for (let i = 0; i < count; i++) {
    const mv = moves[i];
    const promo = (mv >> 12) & 7;
    const to = (mv >> 6) & 63;
    const capVal = promo !== 0 ? 900 : P_VAL[Math.abs(b.sq[to])] || 100;
    if (promo === 0 && standPat + capVal + 200 < alpha) continue;

    if (!makeMove(b, mv, undo)) continue;
    const score = -qSearchFast(b, -beta, -alpha, ply + 1, qLeft - 1, ctx);
    unmakeMove(b, mv, undo);
    if (ctx.aborted) return 0;
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamaxFast(b: FastBoard, depth: number, ply: number, alpha: number, beta: number, ctx: FastSearchCtx): number {
  ctx.nodes++;
  if ((ctx.nodes & 2047) === 0 && performance.now() > ctx.deadline) {
    ctx.aborted = true;
    return 0;
  }

  const ownKing = b.side === 1 ? b.wk : b.bk;
  const inCheck = isAttacked(b, ownKing, -b.side);
  // Check extension!
  const effDepth = inCheck && ply < 18 ? depth + 1 : depth;

  if (effDepth <= 0 || ply >= 24) {
    return qSearchFast(b, alpha, beta, ply, ctx.maxQDepth, ctx);
  }

  const origAlpha = alpha;
  const ttIdx = b.hash & TT_MASK;
  let ttMv = 0;
  if (ctx.ttHash[ttIdx] === b.hash && ctx.ttDepth[ttIdx] !== -1) {
    ttMv = ctx.ttMove[ttIdx];
    if (ctx.ttDepth[ttIdx] >= effDepth && ply > 0) {
      const ts = ctx.ttScore[ttIdx];
      const fl = ctx.ttFlag[ttIdx];
      if (fl === TT_EXACT) return ts;
      if (fl === TT_LOWER && ts > alpha) alpha = ts;
      else if (fl === TT_UPPER && ts < beta) beta = ts;
      if (alpha >= beta) return ts;
    }
  }

  // Null-move pruning (speeds up search massively at depth >= 3!)
  if (ctx.allowNullMove && !inCheck && effDepth >= 3 && ply > 0 && beta < 80000) {
    const savedEp = b.ep;
    const savedHash = b.hash;
    b.hash ^= Z_EP[b.ep === -1 ? 64 : b.ep] ^ Z_EP[64] ^ Z_SIDE;
    b.ep = -1;
    b.side = -b.side;
    const R = effDepth >= 6 ? 3 : 2;
    const nullScore = -negamaxFast(b, effDepth - 1 - R, ply + 1, -beta, -beta + 1, ctx);
    b.side = -b.side;
    b.ep = savedEp;
    b.hash = savedHash;
    if (ctx.aborted) return 0;
    if (nullScore >= beta) return beta;
  }

  const moves = ctx.moveBufs[ply];
  const undo = ctx.undoBufs[ply];
  const count = genPseudoMoves(b, false, moves);
  sortMovesInPlace(b, moves, count, ttMv, ply, ctx, SCORE_BUFS[ply]);

  let legalCount = 0;
  let bestScore = -Infinity;
  let bestMove = 0;

  for (let i = 0; i < count; i++) {
    const mv = moves[i];
    const to = (mv >> 6) & 63;
    const isCap = b.sq[to] !== 0 || ((mv >> 15) & 7) === FLAG_EP;
    const isPromo = ((mv >> 12) & 7) !== 0;

    if (!makeMove(b, mv, undo)) continue;
    legalCount++;

    let val: number;
    if (legalCount === 1) {
      val = -negamaxFast(b, effDepth - 1, ply + 1, -beta, -alpha, ctx);
    } else {
      // Late Move Reductions (LMR) for quiet late moves!
      let red = 0;
      if (effDepth >= 3 && legalCount >= 4 && !inCheck && !isCap && !isPromo) {
        red = legalCount >= 10 && effDepth >= 5 ? 2 : 1;
      }
      val = -negamaxFast(b, effDepth - 1 - red, ply + 1, -alpha - 1, -alpha, ctx);
      if (val > alpha && red > 0 && !ctx.aborted) {
        val = -negamaxFast(b, effDepth - 1, ply + 1, -alpha - 1, -alpha, ctx);
      }
      if (val > alpha && val < beta && !ctx.aborted) {
        val = -negamaxFast(b, effDepth - 1, ply + 1, -beta, -alpha, ctx);
      }
    }

    unmakeMove(b, mv, undo);
    if (ctx.aborted) return 0;

    if (val > bestScore) {
      bestScore = val;
      bestMove = mv;
    }
    if (val > alpha) alpha = val;
    if (alpha >= beta) {
      if (!isCap && !isPromo) {
        const kBase = (ply & 31) << 1;
        if (ctx.killers[kBase] !== mv) {
          ctx.killers[kBase + 1] = ctx.killers[kBase];
          ctx.killers[kBase] = mv;
        }
        const from = mv & 63;
        ctx.history[(from << 6) | to] += effDepth * effDepth;
      }
      break;
    }
  }

  if (legalCount === 0) {
    return inCheck ? -(99000 - ply) : 0; // Checkmate vs Stalemate!
  }

  ctx.ttHash[ttIdx] = b.hash;
  ctx.ttDepth[ttIdx] = effDepth;
  ctx.ttScore[ttIdx] = bestScore;
  ctx.ttMove[ttIdx] = bestMove;
  ctx.ttFlag[ttIdx] = bestScore <= origAlpha ? TT_UPPER : bestScore >= beta ? TT_LOWER : TT_EXACT;

  return bestScore;
}

const PROMO_SYMBOLS: Record<number, PieceSymbol> = { 2: 'n', 3: 'b', 4: 'r', 5: 'q' };

function unpackToMove(mv: number): { from: string; to: string; promotion?: PieceSymbol } {
  const from = mv & 63;
  const to = (mv >> 6) & 63;
  const promo = (mv >> 12) & 7;
  return {
    from: `${FILES[from & 7]}${RANKS[from >> 3]}`,
    to: `${FILES[to & 7]}${RANKS[to >> 3]}`,
    promotion: promo ? PROMO_SYMBOLS[promo] : undefined,
  };
}

/**
 * Picks a blazingly strong, strictly legal chess move scaled cleanly from 500 to 3000 ELO.
 * Powered by a fast internal 8×8 mailbox engine with Iterative Deepening, Transposition Table,
 * Null-Move Pruning, Late Move Reductions, Killer/History Heuristics, Check Extensions,
 * Delta-Pruned Quiescence Search, and a curated GM Opening Book.
 */
export function pickChessAiMove(fen: string, elo: number): Move | null {
  const game = new Chess(fen);
  const legalMoves = game.moves({ verbose: true });
  if (legalMoves.length === 0) return null;
  if (legalMoves.length === 1) return legalMoves[0];

  const clamped = Math.max(500, Math.min(3000, elo));

  // Curated Opening Book
  const bk = fenPosKey(fen);
  const bookSans = OPENING_BOOK[bk];
  if (bookSans && bookSans.length > 0) {
    const prob = clamped >= 1500 ? 1.0 : clamped >= 1000 ? 0.9 : 0.7;
    if (Math.random() < prob) {
      const limit = clamped >= 2500 ? Math.min(2, bookSans.length) : bookSans.length;
      const pickSan = bookSans[Math.floor(Math.random() * limit)];
      const match = legalMoves.find((m) => m.san === pickSan);
      if (match) return match;
    }
  }

  const fb = parseFen(fen);

  // Calibrated depth & budgets (blazing fast with internal mailbox!)
  const maxDepth =
    clamped >= 2800 ? 8 : clamped >= 2400 ? 7 : clamped >= 2000 ? 6 : clamped >= 1500 ? 5 : clamped >= 1100 ? 4 : clamped >= 800 ? 3 : 3;
  const maxQDepth = clamped >= 2400 ? 7 : clamped >= 1600 ? 6 : 5;
  const timeBudgetMs =
    clamped >= 2800 ? 2200 : clamped >= 2400 ? 1500 : clamped >= 2000 ? 950 : clamped >= 1500 ? 600 : clamped >= 1100 ? 450 : 240;

  // Noise ONLY for genuinely low ratings; 1800+ plays pure engine precision!
  const noiseAmp =
    clamped >= 1800
      ? 0
      : clamped >= 1300
        ? 4 + (1800 - clamped) * 0.015
        : clamped >= 1000
          ? 12 + (1300 - clamped) * 0.04
          : 28 + (1000 - clamped) * 0.055; // ~55cp max at 500 (balanced beginner, NO free knights!)

  const searchStart = performance.now();
  const ctx = createSearchCtx(searchStart + timeBudgetMs, maxQDepth, clamped >= 1400);

  // Generate root legal moves in fast format
  const rawRoot = ctx.moveBufs[0];
  const rawCount = genPseudoMoves(fb, false, rawRoot);
  const rootMoves: number[] = [];
  const rootUndo = makeUndo();
  for (let i = 0; i < rawCount; i++) {
    if (makeMove(fb, rawRoot[i], rootUndo)) {
      rootMoves.push(rawRoot[i]);
      unmakeMove(fb, rawRoot[i], rootUndo);
    }
  }
  if (rootMoves.length === 0) return legalMoves[0];

  let completed: Array<{ mv: number; score: number }> = [];

  for (let d = 1; d <= maxDepth; d++) {
    const round: Array<{ mv: number; score: number }> = [];
    let alpha = -Infinity;
    const beta = Infinity;
    ctx.aborted = false;

    for (let i = 0; i < rootMoves.length; i++) {
      const mv = rootMoves[i];
      if (!makeMove(fb, mv, rootUndo)) continue;
      const score = -negamaxFast(fb, d - 1, 1, -beta, -alpha, ctx);
      unmakeMove(fb, mv, rootUndo);
      if (ctx.aborted) break;
      round.push({ mv, score });
      if (score > alpha) alpha = score;
    }

    if (ctx.aborted && round.length < rootMoves.length) break;

    round.sort((a, b) => b.score - a.score);
    completed = round;
    for (let i = 0; i < round.length; i++) rootMoves[i] = round[i].mv;

    // Found forced checkmate! Execute immediately!
    if (round[0] && round[0].score > 90000) break;
    if (performance.now() - searchStart > timeBudgetMs * 0.72) break;
  }

  if (completed.length === 0) return legalMoves[0];

  let chosenMv = completed[0].mv;
  if (noiseAmp > 0 && completed.length > 1) {
    const bestScore = completed[0].score;
    // Strict blunder cap so even 500 ELO plays sensible chess & 1200 ELO crushes mistakes!
    const cap = clamped >= 1200 ? 40 : clamped >= 900 ? 75 : 130;
    const candidates = completed.filter((c) => bestScore - c.score <= cap);
    const pool = candidates.length > 0 ? candidates : [completed[0]];
    const withNoise = pool.map((c) => ({
      mv: c.mv,
      sc: c.score + (Math.random() - 0.5) * 2 * noiseAmp,
    }));
    withNoise.sort((a, b) => b.sc - a.sc);
    chosenMv = withNoise[0].mv;
  }

  const unpacked = unpackToMove(chosenMv);
  const found = legalMoves.find(
    (m) =>
      m.from === unpacked.from &&
      m.to === unpacked.to &&
      (m.promotion ?? undefined) === (unpacked.promotion ?? undefined)
  );
  return found ?? legalMoves[0];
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
