/**
 * ChessScene — the 3D orchestrator
 * --------------------------------
 * Wires together scene setup, the board renderer, the piece manager and the
 * animation manager, owns the render loop, and handles all pointer input via
 * a raycaster. Gameplay rules live in React/chess.js — this class only knows
 * how to *show* the game and report which square the user clicked.
 */

import * as THREE from "three";
import type { Move, Square } from "chess.js";
import { AnimationManager, easeInOutCubic, easeOutBack, easeOutCubic } from "./animationManager";
import { BoardRenderer, type LegalTarget } from "./boardRenderer";
import { BOARD_TOP_Y, COLORS, enPassantCaptureSquare, squareToWorld } from "./constants";
import { PieceManager, type BoardSnapshot, type PieceObject } from "./pieceManager";
import { createSceneContext, type SceneContext } from "./sceneSetup";

export interface ChessSceneCallbacks {
  onSquareClick: (square: Square) => void;
}

const CLICK_DRAG_THRESHOLD = 6; // px — beyond this a pointer-up is a camera drag, not a click

export class ChessScene {
  private ctx: SceneContext;
  private board = new BoardRenderer();
  private pieces = new PieceManager();
  private anim = new AnimationManager();
  private clock = new THREE.Clock();

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private downPos: { x: number; y: number } | null = null;

  private rafId = 0;
  private running = false;
  private inputEnabled = true;

  private selectedPiece: PieceObject | null = null;
  private checkPiece: PieceObject | null = null;

  private resizeObserver: ResizeObserver;

  constructor(
    private container: HTMLElement,
    private callbacks: ChessSceneCallbacks,
  ) {
    this.ctx = createSceneContext(container);
    this.ctx.scene.add(this.board.group);
    this.ctx.scene.add(this.pieces.group);

    // Start the camera high for a cinematic reveal; orientForColor settles it.
    this.ctx.camera.position.set(0, 30, 28);
    this.ctx.controls.update();

    const el = this.ctx.renderer.domElement;
    el.style.display = "block";
    el.style.touchAction = "none";
    el.addEventListener("pointerdown", this.onPointerDown);
    el.addEventListener("pointerup", this.onPointerUp);
    el.addEventListener("pointermove", this.onPointerMove);
    el.addEventListener("pointerleave", this.onPointerLeave);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
  }

  // --- Lifecycle --------------------------------------------------------

  start(): void {
    if (this.running) return;
    this.running = true;
    this.clock.start();
    this.loop();
  }

  private loop = (): void => {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.05);

    this.anim.update(dt);
    this.updateGlows();
    this.ctx.controls.update();
    this.ctx.renderer.render(this.ctx.scene, this.ctx.camera);
  };

  /** Pulse the selection glow and hold a steady red glow on a king in check. */
  private updateGlows(): void {
    const t = this.clock.elapsedTime;
    if (this.selectedPiece) {
      const pulse = 0.35 + Math.sin(t * 5) * 0.22;
      this.selectedPiece.material.emissive.setHex(COLORS.select);
      this.selectedPiece.material.emissiveIntensity = pulse;
    }
    if (this.checkPiece && this.checkPiece !== this.selectedPiece) {
      const pulse = 0.55 + Math.sin(t * 6) * 0.3;
      this.checkPiece.material.emissive.setHex(COLORS.check);
      this.checkPiece.material.emissiveIntensity = pulse;
    }
  }

  private clearGlow(piece: PieceObject | null): void {
    if (!piece) return;
    piece.material.emissive.setHex(0x000000);
    piece.material.emissiveIntensity = 0;
  }

  // --- Public state API (driven by React/chess.js) ----------------------

  buildPosition(board: BoardSnapshot): void {
    this.selectedPiece = null;
    this.checkPiece = null;
    this.pieces.build(board);
  }

  setSelection(square: Square | null): void {
    if (this.selectedPiece && this.selectedPiece !== this.checkPiece) {
      this.clearGlow(this.selectedPiece);
    }
    this.selectedPiece = square ? this.pieces.get(square) ?? null : null;
    this.board.setSelection(square);
  }

  setLegalTargets(targets: LegalTarget[]): void {
    this.board.setLegalTargets(targets);
  }

  clearLegalTargets(): void {
    this.board.clearLegalTargets();
  }

  setLastMove(from: Square | null, to: Square | null): void {
    this.board.setLastMove(from, to);
  }

  setCheck(square: Square | null): void {
    if (this.checkPiece && this.checkPiece !== this.selectedPiece) {
      this.clearGlow(this.checkPiece);
    }
    this.checkPiece = square ? this.pieces.get(square) ?? null : null;
    this.board.setCheck(square);
  }

  setInputEnabled(enabled: boolean): void {
    this.inputEnabled = enabled;
    if (!enabled) this.board.setHover(null);
  }

  get isBusy(): boolean {
    return this.anim.isBusy;
  }

  // --- Move animation ---------------------------------------------------

  /** Animate a chess.js move: capture fade, slide (+ hop for knights),
   *  castling rook, then promotion pop-in. Resolves when fully settled. */
  async animateMove(move: Move): Promise<void> {
    const piece = this.pieces.get(move.from);
    if (!piece) return;

    // Capture (handle en passant's offset square).
    if (move.captured) {
      const capSquare = move.flags.includes("e")
        ? enPassantCaptureSquare(move.from, move.to)
        : move.to;
      const captured = this.pieces.detach(capSquare);
      if (captured) void this.animateCapture(captured); // overlaps with the slide
    }

    // Move the logical mapping now, then animate the visual slide.
    this.pieces.relocate(move.from, move.to);
    await this.slide(piece.group, move.from, move.to, move.piece === "n");

    // Castling — move the rook too.
    if (move.flags.includes("k") || move.flags.includes("q")) {
      await this.animateCastleRook(move);
    }

    // Promotion — swap the pawn mesh for the chosen piece with a pop.
    if (move.promotion) {
      const promoted = this.pieces.replace(move.to, move.promotion, move.color);
      await this.spawnPop(promoted.group);
    }
  }

  private async slide(group: THREE.Group, from: Square, to: Square, isKnight: boolean): Promise<void> {
    const a = squareToWorld(from);
    const b = squareToWorld(to);
    const hop = isKnight ? 1.1 : 0.18; // knights leap, others glide
    await this.anim.tween({
      duration: 0.5,
      ease: easeInOutCubic,
      onUpdate: (t) => {
        group.position.x = THREE.MathUtils.lerp(a.x, b.x, t);
        group.position.z = THREE.MathUtils.lerp(a.z, b.z, t);
        group.position.y = BOARD_TOP_Y + Math.sin(t * Math.PI) * hop;
      },
    });
    group.position.set(b.x, BOARD_TOP_Y, b.z);
  }

  private async animateCastleRook(move: Move): Promise<void> {
    const rank = move.color === "w" ? "1" : "8";
    const [rookFrom, rookTo] = move.flags.includes("k")
      ? [(`h${rank}`) as Square, (`f${rank}`) as Square]
      : [(`a${rank}`) as Square, (`d${rank}`) as Square];
    const rook = this.pieces.get(rookFrom);
    if (!rook) return;
    this.pieces.relocate(rookFrom, rookTo);
    await this.slide(rook.group, rookFrom, rookTo, false);
  }

  private async animateCapture(piece: PieceObject): Promise<void> {
    const startY = piece.group.position.y;
    const mat = piece.material;
    mat.transparent = true;
    await this.anim.tween({
      duration: 0.45,
      ease: easeOutCubic,
      onUpdate: (t) => {
        piece.group.position.y = startY + t * 1.3;
        piece.group.scale.setScalar(0.92 * (1 - t));
        piece.group.rotation.y = t * Math.PI;
        mat.opacity = 1 - t;
      },
      onComplete: () => this.pieces.destroy(piece),
    });
  }

  private async spawnPop(group: THREE.Group): Promise<void> {
    group.scale.setScalar(0.001);
    await this.anim.tween({
      duration: 0.4,
      ease: easeOutBack,
      onUpdate: (t) => group.scale.setScalar(0.92 * t),
    });
    group.scale.setScalar(0.92);
  }

  // --- Camera -----------------------------------------------------------

  /** Smoothly move the camera to the given side's point of view. */
  orientForColor(color: "w" | "b", animate = true): void {
    const target = color === "w" ? new THREE.Vector3(0, 16, 18) : new THREE.Vector3(0, 16, -18);
    if (!animate) {
      this.ctx.camera.position.copy(target);
      this.ctx.controls.update();
      return;
    }
    const start = this.ctx.camera.position.clone();
    void this.anim.tween({
      duration: 1.1,
      ease: easeInOutCubic,
      onUpdate: (t) => this.ctx.camera.position.lerpVectors(start, target, t),
    });
  }

  // --- Pointer / raycasting --------------------------------------------

  private pick(event: PointerEvent): Square | null {
    const rect = this.ctx.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.ctx.camera);

    const hits = this.raycaster.intersectObjects([this.board.tiles, this.pieces.group], true);
    for (const hit of hits) {
      const square = this.findSquare(hit.object);
      if (square) return square;
    }
    return null;
  }

  /** Climb the parent chain to the object that carries a `square` tag. */
  private findSquare(obj: THREE.Object3D | null): Square | null {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      const sq = cur.userData?.square as Square | undefined;
      if (sq) return sq;
      cur = cur.parent;
    }
    return null;
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.downPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.downPos) return;
    const moved = Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y);
    this.downPos = null;
    if (moved > CLICK_DRAG_THRESHOLD) return; // it was a camera drag
    if (!this.inputEnabled || this.isBusy) return;
    const square = this.pick(e);
    if (square) this.callbacks.onSquareClick(square);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.inputEnabled) return;
    const square = this.pick(e);
    this.board.setHover(square);
    this.ctx.renderer.domElement.style.cursor = square ? "pointer" : "default";
  };

  private onPointerLeave = (): void => {
    this.board.setHover(null);
  };

  private handleResize(): void {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w === 0 || h === 0) return;
    this.ctx.camera.aspect = w / h;
    this.ctx.camera.updateProjectionMatrix();
    this.ctx.renderer.setSize(w, h);
  }

  // --- Teardown ---------------------------------------------------------

  dispose(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();

    const el = this.ctx.renderer.domElement;
    el.removeEventListener("pointerdown", this.onPointerDown);
    el.removeEventListener("pointerup", this.onPointerUp);
    el.removeEventListener("pointermove", this.onPointerMove);
    el.removeEventListener("pointerleave", this.onPointerLeave);

    this.anim.clear();
    this.board.dispose();
    this.pieces.dispose();
    this.ctx.controls.dispose();
    this.ctx.renderer.dispose();
    if (el.parentNode) el.parentNode.removeChild(el);
  }
}
