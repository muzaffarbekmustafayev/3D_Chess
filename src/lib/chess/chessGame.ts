/**
 * Chess Logic module
 * --------------------
 * Thin, typed helpers built on top of `chess.js`. All chess rules
 * (legal moves, check, checkmate, stalemate, castling, en passant,
 * promotion, draw detection, move history) come from chess.js — this
 * file only exposes the small, game-specific helpers the UI / 3D layer
 * needs, so the rest of the app never touches chess.js internals directly.
 */

import { Chess } from "chess.js";
import type { Color, Move, PieceSymbol, Square } from "chess.js";

export type { Color, Move, PieceSymbol, Square };

/** Result of a finished game, surfaced to the UI for the Game Over modal. */
export interface GameStatus {
  over: boolean;
  /** Why the game ended (only meaningful when `over` is true). */
  reason:
    | "checkmate"
    | "stalemate"
    | "threefold"
    | "insufficient"
    | "fiftymove"
    | "draw"
    | null;
  /** Winning color, or null for a draw / ongoing game. */
  winner: Color | null;
}

/** Captured pieces, grouped by the color that did the capturing. */
export interface CapturedPieces {
  /** Black pieces captured by White. */
  w: PieceSymbol[];
  /** White pieces captured by Black. */
  b: PieceSymbol[];
}

/**
 * Inspect a chess.js instance and return a normalized game status.
 * Order matters: checkmate before the generic draw checks.
 */
export function getGameStatus(chess: Chess): GameStatus {
  if (chess.isCheckmate()) {
    // The side to move is checkmated, so the *other* side won.
    return { over: true, reason: "checkmate", winner: chess.turn() === "w" ? "b" : "w" };
  }
  if (chess.isStalemate()) {
    return { over: true, reason: "stalemate", winner: null };
  }
  if (chess.isThreefoldRepetition()) {
    return { over: true, reason: "threefold", winner: null };
  }
  if (chess.isInsufficientMaterial()) {
    return { over: true, reason: "insufficient", winner: null };
  }
  if (chess.isDraw()) {
    // chess.isDraw() also covers the 50-move rule.
    return { over: true, reason: "fiftymove", winner: null };
  }
  return { over: false, reason: null, winner: null };
}

/** Find the square the given color's king currently stands on. */
export function findKingSquare(chess: Chess, color: Color): Square | null {
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.type === "k" && cell.color === color) {
        return cell.square;
      }
    }
  }
  return null;
}

/**
 * Walk the full move history and tally captured pieces per side.
 * Recomputed from scratch after every move so it always matches the board.
 */
export function getCapturedPieces(chess: Chess): CapturedPieces {
  const captured: CapturedPieces = { w: [], b: [] };
  for (const move of chess.history({ verbose: true }) as Move[]) {
    if (move.captured) {
      // `move.color` is the side that made the capture.
      captured[move.color].push(move.captured);
    }
  }
  return captured;
}

/** All legal verbose moves originating from a single square. */
export function legalMovesFrom(chess: Chess, square: Square): Move[] {
  return chess.moves({ square, verbose: true }) as Move[];
}

/**
 * Determine whether moving from -> to is a pawn promotion. If it is,
 * chess.js exposes several candidate moves (one per promotion piece);
 * we only need to know that promotion is required so the UI can prompt.
 */
export function isPromotionMove(chess: Chess, from: Square, to: Square): boolean {
  return legalMovesFrom(chess, from).some((m) => m.to === to && m.promotion);
}

/** Group SAN history into display rows: { number, white, black }. */
export function toMoveRows(history: string[]): { no: number; white: string; black?: string }[] {
  const rows: { no: number; white: string; black?: string }[] = [];
  for (let i = 0; i < history.length; i += 2) {
    rows.push({
      no: i / 2 + 1,
      white: history[i],
      black: history[i + 1],
    });
  }
  return rows;
}

/** Convenience re-export so callers can `new ChessEngine()` without importing chess.js. */
export { Chess as ChessEngine };
