/**
 * AI Engine module
 * ----------------
 * A self-contained chess AI built on a negamax search with alpha-beta
 * pruning, MVV-LVA move ordering and a material + piece-square-table
 * evaluation. Three difficulty levels:
 *
 *   easy   -> random legal move
 *   medium -> negamax depth 2
 *   hard   -> negamax depth 3 (with move ordering for speed)
 *
 * The engine mutates a single Chess instance with move()/undo() instead of
 * cloning it on every node, which keeps the search fast enough to run on the
 * main thread for these depths.
 */

import type { Chess } from "chess.js";
import type { Color, Move, PieceSymbol } from "chess.js";

export type Difficulty = "easy" | "medium" | "hard";

/** Centipawn material values. King is huge so it dominates any exchange. */
const VALUE: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const MATE = 1_000_000;

/**
 * Piece-square tables, written from White's perspective with rank 8 at the
 * top (index 0 = a8 ... index 63 = h1). Black mirrors vertically.
 */
const PST: Record<PieceSymbol, number[]> = {
  p: [
      0,   0,   0,   0,   0,   0,   0,   0,
     50,  50,  50,  50,  50,  50,  50,  50,
     10,  10,  20,  30,  30,  20,  10,  10,
      5,   5,  10,  25,  25,  10,   5,   5,
      0,   0,   0,  20,  20,   0,   0,   0,
      5,  -5, -10,   0,   0, -10,  -5,   5,
      5,  10,  10, -20, -20,  10,  10,   5,
      0,   0,   0,   0,   0,   0,   0,   0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20,   0,   0,   0,   0, -20, -40,
    -30,   0,  10,  15,  15,  10,   0, -30,
    -30,   5,  15,  20,  20,  15,   5, -30,
    -30,   0,  15,  20,  20,  15,   0, -30,
    -30,   5,  10,  15,  15,  10,   5, -30,
    -40, -20,   0,   5,   5,   0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10,   0,   0,   0,   0,   0,   0, -10,
    -10,   0,   5,  10,  10,   5,   0, -10,
    -10,   5,   5,  10,  10,   5,   5, -10,
    -10,   0,  10,  10,  10,  10,   0, -10,
    -10,  10,  10,  10,  10,  10,  10, -10,
    -10,   5,   0,   0,   0,   0,   5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  r: [
      0,   0,   0,   0,   0,   0,   0,   0,
      5,  10,  10,  10,  10,  10,  10,   5,
     -5,   0,   0,   0,   0,   0,   0,  -5,
     -5,   0,   0,   0,   0,   0,   0,  -5,
     -5,   0,   0,   0,   0,   0,   0,  -5,
     -5,   0,   0,   0,   0,   0,   0,  -5,
     -5,   0,   0,   0,   0,   0,   0,  -5,
      0,   0,   0,   5,   5,   0,   0,   0,
  ],
  q: [
    -20, -10, -10,  -5,  -5, -10, -10, -20,
    -10,   0,   0,   0,   0,   0,   0, -10,
    -10,   0,   5,   5,   5,   5,   0, -10,
     -5,   0,   5,   5,   5,   5,   0,  -5,
      0,   0,   5,   5,   5,   5,   0,  -5,
    -10,   5,   5,   5,   5,   5,   0, -10,
    -10,   0,   5,   0,   0,   0,   0, -10,
    -20, -10, -10,  -5,  -5, -10, -10, -20,
  ],
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
     20,  20,   0,   0,   0,   0,  20,  20,
     20,  30,  10,   0,   0,  10,  30,  20,
  ],
};

/** Look up the PST bonus for a piece, mirroring the table for Black. */
function pstValue(type: PieceSymbol, rank: number, file: number, color: Color): number {
  const index = color === "w" ? (8 - rank) * 8 + file : (rank - 1) * 8 + file;
  return PST[type][index];
}

/**
 * Static evaluation from White's perspective (positive = good for White).
 * Iterates the board once summing material + positional bonuses.
 */
function evaluate(chess: Chess): number {
  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const rank = 8 - r; // board() row 0 = rank 8
      const file = c; // col 0 = file a
      const worth = VALUE[piece.type] + pstValue(piece.type, rank, file, piece.color);
      score += piece.color === "w" ? worth : -worth;
    }
  }
  return score;
}

/**
 * Order moves so the most promising are tried first — captures (by
 * Most-Valuable-Victim / Least-Valuable-Attacker) and promotions go to the
 * front, which dramatically improves alpha-beta cutoffs.
 */
function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => orderScore(b) - orderScore(a));
}

function orderScore(m: Move): number {
  let s = 0;
  if (m.captured) s += 10 * VALUE[m.captured] - VALUE[m.piece];
  if (m.promotion) s += VALUE[m.promotion];
  return s;
}

/**
 * Negamax search with alpha-beta pruning. Returns the score relative to the
 * side to move (so the caller always maximizes).
 */
function negamax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  color: number,
  ply: number,
): number {
  if (depth <= 0) {
    return color * evaluate(chess);
  }

  const moves = chess.moves({ verbose: true }) as Move[];

  // No legal moves -> checkmate (very bad) or stalemate (neutral).
  if (moves.length === 0) {
    return chess.isCheck() ? -MATE + ply : 0;
  }
  // Cheap draw shortcut.
  if (chess.isInsufficientMaterial()) return 0;

  let best = -Infinity;
  for (const m of orderMoves(moves)) {
    chess.move({ from: m.from, to: m.to, promotion: m.promotion });
    const score = -negamax(chess, depth - 1, -beta, -alpha, -color, ply + 1);
    chess.undo();

    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break; // beta cutoff
  }
  return best;
}

/**
 * Pick the AI's move for the current position. Returns a verbose chess.js
 * Move (or null if there are no legal moves — the caller treats that as
 * game over). The caller is responsible for actually playing it.
 */
export function findBestMove(chess: Chess, difficulty: Difficulty): Move | null {
  const moves = chess.moves({ verbose: true }) as Move[];
  if (moves.length === 0) return null;

  // Easy: just a random legal move.
  if (difficulty === "easy") {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const depth = difficulty === "medium" ? 2 : 3;
  const color = chess.turn() === "w" ? 1 : -1;

  let bestMove: Move | null = null;
  let bestScore = -Infinity;
  let alpha = -Infinity;
  const beta = Infinity;

  for (const m of orderMoves(moves)) {
    chess.move({ from: m.from, to: m.to, promotion: m.promotion });
    const score = -negamax(chess, depth - 1, -beta, -alpha, -color, 1);
    chess.undo();

    // Tiny random tie-break keeps equal positions from always playing the
    // same move, so the AI feels less robotic.
    const jittered = score + (Math.random() - 0.5) * 0.001;
    if (jittered > bestScore) {
      bestScore = jittered;
      bestMove = m;
    }
    if (score > alpha) alpha = score;
  }

  return bestMove ?? moves[0];
}
