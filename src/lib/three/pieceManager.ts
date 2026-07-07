/**
 * Piece Manager
 * -------------
 * Owns the live piece meshes and the square -> mesh mapping. It builds the
 * starting position from a chess.js board snapshot and exposes the low-level
 * operations the ChessScene uses to animate moves (relocate, remove, spawn,
 * replace for promotion). It does NOT run animations itself — it just keeps
 * the model of "what piece is where" in sync.
 */

import * as THREE from "three";
import type { Color, PieceSymbol, Square } from "chess.js";
import { squareToWorld } from "./constants";
import { createPiece } from "./pieceFactory";

export interface PieceObject {
  group: THREE.Group;
  type: PieceSymbol;
  color: Color;
  material: THREE.MeshPhysicalMaterial;
}

/** A board snapshot as returned by chess.js `board()`. */
export type BoardSnapshot = ({ square: Square; type: PieceSymbol; color: Color } | null)[][];

export class PieceManager {
  readonly group = new THREE.Group();
  private bySquare = new Map<Square, PieceObject>();

  /** (Re)build all pieces from a board snapshot. Clears any existing pieces. */
  build(board: BoardSnapshot): void {
    this.clear();
    for (const row of board) {
      for (const cell of row) {
        if (cell) this.spawn(cell.square, cell.type, cell.color);
      }
    }
  }

  /** Create a new piece at a square and register it. */
  spawn(square: Square, type: PieceSymbol, color: Color): PieceObject {
    const { group, material } = createPiece(type, color);
    const pos = squareToWorld(square);
    group.position.copy(pos);
    group.userData.square = square; // climbed to by the raycaster
    const piece: PieceObject = { group, type, color, material };
    this.group.add(group);
    this.bySquare.set(square, piece);
    return piece;
  }

  get(square: Square): PieceObject | undefined {
    return this.bySquare.get(square);
  }

  has(square: Square): boolean {
    return this.bySquare.has(square);
  }

  /** Update the map after a move has visually arrived (does not animate). */
  relocate(from: Square, to: Square): void {
    const piece = this.bySquare.get(from);
    if (!piece) return;
    this.bySquare.delete(from);
    this.bySquare.set(to, piece);
    piece.group.userData.square = to;
  }

  /** Remove a piece from the map immediately; returns it so it can be animated out. */
  detach(square: Square): PieceObject | undefined {
    const piece = this.bySquare.get(square);
    if (piece) this.bySquare.delete(square);
    return piece;
  }

  /** Fully remove a piece from the scene and free its GPU resources. */
  destroy(piece: PieceObject): void {
    this.group.remove(piece.group);
    piece.group.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    piece.material.dispose();
  }

  /** Promotion: swap a pawn mesh for the promoted piece at the same square. */
  replace(square: Square, type: PieceSymbol, color: Color): PieceObject {
    const existing = this.bySquare.get(square);
    if (existing) this.destroy(existing);
    return this.spawn(square, type, color);
  }

  clear(): void {
    for (const piece of this.bySquare.values()) this.destroy(piece);
    this.bySquare.clear();
  }

  dispose(): void {
    this.clear();
  }
}
