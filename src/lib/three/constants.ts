/**
 * Shared 3D constants & coordinate helpers.
 * One source of truth for board geometry so the scene, board renderer,
 * piece manager and animation code all agree on where a square lives.
 */

import * as THREE from "three";
import type { Square } from "chess.js";

/** World size of a single board square. */
export const SQUARE_SIZE = 2;

/** Half the playable board span (4 squares either side of center). */
export const BOARD_HALF = SQUARE_SIZE * 4;

/** Y of the tile top surface — pieces rest here. */
export const BOARD_TOP_Y = 0;

/** Premium colour palette (marble + obsidian + accents). */
export const COLORS = {
  lightTile: 0xe9e2d0, // warm marble
  darkTile: 0x4a5260, // slate
  frame: 0x20232b, // dark border
  floor: 0x0c0e14, // glossy arena floor
  whitePiece: 0xf3efe3, // ivory
  blackPiece: 0x14161d, // obsidian
  select: 0x4fd1c5, // teal glow for selection
  legal: 0x38e07b, // green for legal targets
  capture: 0xff5d73, // red/pink for capture targets
  lastMove: 0xf5c451, // gold for last move
  check: 0xff3b3b, // red for king in check
  hover: 0xffffff, // soft white hover
} as const;

const FILES = "abcdefgh";

/** Convert an algebraic square (e.g. "e4") to a world-space position. */
export function squareToWorld(square: Square): THREE.Vector3 {
  const file = FILES.indexOf(square[0]); // a=0 ... h=7
  const rank = parseInt(square[1], 10); // 1 ... 8
  return new THREE.Vector3(
    (file - 3.5) * SQUARE_SIZE, // x: file a (left) -> h (right)
    BOARD_TOP_Y,
    (3.5 - (rank - 1)) * SQUARE_SIZE, // z: rank 1 (near) -> 8 (far)
  );
}

/** Build the algebraic name for a file/rank index pair (0-based). */
export function indexToSquare(fileIndex: number, rankIndex: number): Square {
  return `${FILES[fileIndex]}${rankIndex + 1}` as Square;
}

/** For en passant: the captured pawn sits on the mover's rank, target's file. */
export function enPassantCaptureSquare(from: Square, to: Square): Square {
  return `${to[0]}${from[1]}` as Square;
}
