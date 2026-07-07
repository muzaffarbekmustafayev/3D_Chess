"use client";

/** Premium end-of-game modal: outcome headline + restart / menu actions. */

import type { GameStatus } from "@/lib/chess/chessGame";

const REASON_TEXT: Record<NonNullable<GameStatus["reason"]>, string> = {
  checkmate: "Checkmate",
  stalemate: "Stalemate — draw",
  threefold: "Threefold repetition — draw",
  insufficient: "Insufficient material — draw",
  fiftymove: "Fifty-move rule — draw",
  draw: "Draw",
};

export default function GameOverModal({
  status,
  playerColor,
  isAi,
  onRestart,
  onMenu,
}: {
  status: GameStatus;
  playerColor: "w" | "b";
  isAi: boolean;
  onRestart: () => void;
  onMenu: () => void;
}) {
  const reason = status.reason ? REASON_TEXT[status.reason] : "Game over";

  let headline: string;
  let sub: string;
  if (status.winner) {
    const winnerName = status.winner === "w" ? "White" : "Black";
    headline = `${winnerName} wins`;
    if (isAi) {
      sub = status.winner === playerColor ? "You defeated the AI! 🏆" : "The AI got you this time.";
    } else {
      sub = "By checkmate.";
    }
  } else {
    headline = "It's a draw";
    sub = reason;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md">
      <div className="glass animate-modal-in mx-4 w-full max-w-md rounded-3xl p-9 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-gold to-amber-500 text-3xl shadow-lg">
          {status.winner ? "♛" : "½"}
        </div>
        <h2 className="font-display text-3xl font-extrabold text-white">{headline}</h2>
        <p className="mt-2 text-white/55">{sub}</p>
        <p className="mt-1 text-xs uppercase tracking-widest text-white/30">{reason}</p>

        <div className="mt-8 flex gap-3">
          <button
            onClick={onMenu}
            className="flex-1 rounded-xl border border-white/10 bg-white/5 py-3 text-sm font-medium text-white/75 transition hover:bg-white/10"
          >
            Main menu
          </button>
          <button
            onClick={onRestart}
            className="flex-[2] rounded-xl bg-gradient-to-r from-teal to-emerald-400 py-3 text-sm font-semibold text-slate-900 transition hover:brightness-110"
          >
            Play again
          </button>
        </div>
      </div>
    </div>
  );
}
