"use client";

/**
 * GameClient — the gameplay controller.
 * ------------------------------------
 * Owns the chess.js instance, drives the 3D ChessScene, and connects user
 * input + the AI engine to the rules. The 3D module is imported dynamically
 * inside an effect so Three.js never runs during server rendering.
 *
 * State flow per move:
 *   click -> select / validate -> (promotion?) -> chess.move -> animate ->
 *   sync UI -> (AI's turn? -> think -> AI move)
 */

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { findBestMove, type Difficulty } from "@/lib/ai/engine";
import {
  ChessEngine,
  findKingSquare,
  getCapturedPieces,
  getGameStatus,
  legalMovesFrom,
  type CapturedPieces,
  type GameStatus,
} from "@/lib/chess/chessGame";
import type { ChessScene as ChessSceneInstance } from "@/lib/three/chessScene";
import type { Color, Move, PieceSymbol, Square } from "chess.js";
import GameOverModal from "./GameOverModal";
import PromotionModal from "./PromotionModal";
import SidePanel from "./SidePanel";
import ThinkingIndicator from "./ThinkingIndicator";

interface Props {
  mode: "ai" | "human";
  playerColor: Color;
  difficulty: Difficulty;
}

interface PendingPromotion {
  from: Square;
  to: Square;
  color: Color;
}

export default function GameClient({ mode, playerColor, difficulty }: Props) {
  const router = useRouter();
  const aiColor: Color = playerColor === "w" ? "b" : "w";

  // --- Refs (don't trigger re-renders) ----------------------------------
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<ChessSceneInstance | null>(null);
  const chessRef = useRef(new ChessEngine());
  const selectedRef = useRef<Square | null>(null);
  const promotionRef = useRef<PendingPromotion | null>(null);
  const busyRef = useRef(false);

  // Latest-callback refs so the scene (created once) always calls fresh logic.
  const handleClickRef = useRef<(sq: Square) => void>(() => {});
  const triggerAIRef = useRef<() => void>(() => {});
  const applyMoveRef = useRef<(from: Square, to: Square, promo?: PieceSymbol) => Promise<void>>(
    async () => {},
  );

  // --- UI state ---------------------------------------------------------
  const [turn, setTurn] = useState<Color>("w");
  const [history, setHistory] = useState<string[]>([]);
  const [captured, setCaptured] = useState<CapturedPieces>({ w: [], b: [] });
  const [status, setStatus] = useState<GameStatus>({ over: false, reason: null, winner: null });
  const [inCheck, setInCheck] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [promotion, setPromotion] = useState<PendingPromotion | null>(null);

  // --- Pull all UI-facing state from the chess instance -----------------
  const syncState = () => {
    const chess = chessRef.current;
    const st = getGameStatus(chess);
    setTurn(chess.turn());
    setHistory(chess.history());
    setCaptured(getCapturedPieces(chess));
    setStatus(st);
    setInCheck(chess.isCheck() && !st.over);

    const scene = sceneRef.current;
    if (scene) {
      // Red glow on a king in check (covers checkmate too).
      scene.setCheck(chess.isCheck() ? findKingSquare(chess, chess.turn()) : null);
      // Subtle gold tint on the most recent move's from/to squares.
      const verbose = chess.history({ verbose: true }) as Move[];
      const last = verbose[verbose.length - 1];
      scene.setLastMove(last ? last.from : null, last ? last.to : null);
    }
  };

  // --- Selection helpers ------------------------------------------------
  const selectSquare = (square: Square) => {
    const scene = sceneRef.current;
    if (!scene) return;
    selectedRef.current = square;
    scene.setSelection(square);
    const targets = legalMovesFrom(chessRef.current, square).map((m) => ({
      square: m.to,
      capture: !!m.captured || m.flags.includes("e"),
    }));
    scene.setLegalTargets(targets);
  };

  const deselect = () => {
    const scene = sceneRef.current;
    selectedRef.current = null;
    scene?.setSelection(null);
    scene?.clearLegalTargets();
  };

  // --- Apply a move (human or AI) and animate it ------------------------
  const applyMove = async (from: Square, to: Square, promo?: PieceSymbol) => {
    const chess = chessRef.current;
    const scene = sceneRef.current;
    if (!scene) return;

    let result: Move;
    try {
      result = chess.move({ from, to, promotion: promo });
    } catch {
      return; // illegal — ignore defensively
    }

    deselect();
    busyRef.current = true;
    scene.setInputEnabled(false);
    await scene.animateMove(result);
    busyRef.current = false;
    syncState();

    const st = getGameStatus(chess);
    if (!st.over && mode === "ai" && chess.turn() === aiColor) {
      triggerAIRef.current();
    } else {
      scene.setInputEnabled(true);
    }
  };

  // --- AI turn: show thinking UI, then compute & play -------------------
  const triggerAI = () => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.setInputEnabled(false);
    setThinking(true);

    // Defer so the "thinking" indicator paints before the (blocking) search.
    window.setTimeout(() => {
      let move: Move | null = null;
      try {
        // Search on a clone so the live game can never be left mid-search.
        const sim = new ChessEngine(chessRef.current.fen());
        move = findBestMove(sim, difficulty);
      } catch {
        move = null;
      }
      setThinking(false);
      if (!move) {
        scene.setInputEnabled(true);
        return;
      }
      void applyMoveRef.current(move.from, move.to, move.promotion);
    }, 350);
  };

  // --- Click handling ---------------------------------------------------
  const handleSquareClick = (square: Square) => {
    const chess = chessRef.current;
    const scene = sceneRef.current;
    if (!scene || busyRef.current) return;
    if (getGameStatus(chess).over) return;
    if (promotionRef.current) return; // waiting on a promotion choice
    if (mode === "ai" && chess.turn() !== playerColor) return; // not your turn

    const selected = selectedRef.current;
    const pieceHere = chess.get(square);

    // Nothing selected yet — try to pick up one of our own pieces.
    if (!selected) {
      if (pieceHere && pieceHere.color === chess.turn()) selectSquare(square);
      return;
    }

    // Click the same square -> deselect.
    if (square === selected) {
      deselect();
      return;
    }

    // Click another own piece -> switch selection.
    if (pieceHere && pieceHere.color === chess.turn()) {
      selectSquare(square);
      return;
    }

    // Otherwise attempt to move selected -> square.
    const legal = legalMovesFrom(chess, selected).find((m) => m.to === square);
    if (!legal) {
      deselect();
      return;
    }

    if (legal.promotion) {
      // Defer the actual move until the player picks a promotion piece.
      const pending: PendingPromotion = { from: selected, to: square, color: chess.turn() };
      promotionRef.current = pending;
      setPromotion(pending);
      scene.clearLegalTargets();
      return;
    }

    void applyMove(selected, square);
  };

  // Keep the callback refs pointing at the latest closures every render.
  handleClickRef.current = handleSquareClick;
  triggerAIRef.current = triggerAI;
  applyMoveRef.current = applyMove;

  // --- Promotion choice -------------------------------------------------
  const choosePromotion = (piece: PieceSymbol) => {
    const pending = promotionRef.current;
    if (!pending) return;
    promotionRef.current = null;
    setPromotion(null);
    void applyMove(pending.from, pending.to, piece);
  };

  // --- Restart / menu ---------------------------------------------------
  const restart = () => {
    const scene = sceneRef.current;
    if (!scene) return;
    busyRef.current = false;
    selectedRef.current = null;
    promotionRef.current = null;
    setPromotion(null);
    setThinking(false);

    chessRef.current.reset();
    scene.buildPosition(chessRef.current.board());
    scene.setSelection(null);
    scene.clearLegalTargets();
    scene.setCheck(null);
    scene.setLastMove(null, null);
    scene.setInputEnabled(true);
    scene.orientForColor(playerColor);
    syncState();

    if (mode === "ai" && chessRef.current.turn() === aiColor) triggerAIRef.current();
  };

  const goMenu = () => router.push("/");

  // --- Mount: create the 3D scene (browser only) ------------------------
  useEffect(() => {
    let scene: ChessSceneInstance | null = null;
    let disposed = false;

    (async () => {
      const mod = await import("@/lib/three/chessScene");
      if (disposed || !containerRef.current) return;

      scene = new mod.ChessScene(containerRef.current, {
        onSquareClick: (sq) => handleClickRef.current(sq),
      });
      sceneRef.current = scene;

      scene.buildPosition(chessRef.current.board());
      scene.orientForColor(playerColor);
      scene.start();
      syncState();

      // If the AI plays the first move (player chose Black), kick it off.
      if (mode === "ai" && chessRef.current.turn() === aiColor) triggerAIRef.current();
    })();

    return () => {
      disposed = true;
      scene?.dispose();
      sceneRef.current = null;
    };
    // Intentionally mount-once — gameplay logic runs through refs, not deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden lg:flex-row">
      {/* 3D board canvas mounts here */}
      <div ref={containerRef} className="relative min-h-[48vh] flex-1 lg:min-h-0">
        {thinking && <ThinkingIndicator />}
      </div>

      <SidePanel
        mode={mode}
        difficulty={difficulty}
        playerColor={playerColor}
        turn={turn}
        inCheck={inCheck}
        thinking={thinking}
        captured={captured}
        history={history}
        onRestart={restart}
        onMenu={goMenu}
      />

      {promotion && <PromotionModal color={promotion.color} onSelect={choosePromotion} />}

      {status.over && (
        <GameOverModal
          status={status}
          playerColor={playerColor}
          isAi={mode === "ai"}
          onRestart={restart}
          onMenu={goMenu}
        />
      )}
    </div>
  );
}
