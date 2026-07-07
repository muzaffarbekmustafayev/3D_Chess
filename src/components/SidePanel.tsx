"use client";

/**
 * Side panel (UI manager surface): game mode, turn indicator, captured
 * pieces, move history and the restart / main-menu actions.
 */

import type { Difficulty } from "@/lib/ai/engine";
import type { CapturedPieces as Captured } from "@/lib/chess/chessGame";
import type { Color } from "chess.js";
import CapturedPieces from "./CapturedPieces";
import MoveHistory from "./MoveHistory";

export default function SidePanel({
  mode,
  difficulty,
  playerColor,
  turn,
  inCheck,
  thinking,
  captured,
  history,
  onRestart,
  onMenu,
}: {
  mode: "ai" | "human";
  difficulty: Difficulty;
  playerColor: Color;
  turn: Color;
  inCheck: boolean;
  thinking: boolean;
  captured: Captured;
  history: string[];
  onRestart: () => void;
  onMenu: () => void;
}) {
  const modeLabel =
    mode === "ai"
      ? `AI vs Human · ${difficulty[0].toUpperCase()}${difficulty.slice(1)}`
      : "Human vs Human";

  const turnName = turn === "w" ? "White" : "Black";
  const isPlayerTurn = mode === "ai" && turn === playerColor;

  let turnHint = "";
  if (mode === "ai") {
    turnHint = thinking ? "AI is thinking…" : isPlayerTurn ? "Your move" : "AI's move";
  }

  return (
    <aside className="glass flex w-full max-h-[52vh] flex-col gap-4 overflow-y-auto p-5 lg:h-full lg:max-h-none lg:w-[340px]">
      {/* Title */}
      <div>
        <h1 className="font-display text-xl font-bold">
          <span className="shimmer-text">Royal</span> Chess
        </h1>
        <p className="mt-0.5 text-xs uppercase tracking-wider text-white/40">{modeLabel}</p>
      </div>

      {/* Turn indicator */}
      <div
        className={`rounded-xl border p-4 transition-colors ${
          inCheck ? "border-red-500/40 bg-red-500/10" : "border-white/10 bg-white/5"
        }`}
      >
        <div className="flex items-center gap-3">
          <span
            className={`h-5 w-5 rounded-full border-2 ${
              turn === "w"
                ? "border-white/40 bg-white"
                : "border-white/20 bg-slate-900"
            } ${thinking ? "animate-pulse" : ""}`}
          />
          <div>
            <p className="text-sm font-semibold text-white">{turnName} to move</p>
            {turnHint && <p className="text-xs text-white/45">{turnHint}</p>}
          </div>
        </div>
        {inCheck && (
          <p className="mt-2 text-xs font-semibold text-red-400">⚠ Check!</p>
        )}
      </div>

      {/* Captured pieces */}
      <section>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/40">
          Captured
        </h2>
        <CapturedPieces captured={captured} />
      </section>

      {/* Move history */}
      <section className="flex-1">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/40">
          Move history
        </h2>
        <MoveHistory history={history} />
      </section>

      {/* Actions */}
      <div className="flex gap-3 pt-1">
        <button
          onClick={onMenu}
          className="flex-1 rounded-xl border border-white/10 bg-white/5 py-2.5 text-sm font-medium text-white/75 transition hover:bg-white/10"
        >
          ☰ Menu
        </button>
        <button
          onClick={onRestart}
          className="flex-1 rounded-xl bg-gradient-to-r from-teal to-emerald-400 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110"
        >
          ↻ Restart
        </button>
      </div>
    </aside>
  );
}
