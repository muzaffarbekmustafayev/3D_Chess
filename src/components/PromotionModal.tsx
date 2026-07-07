"use client";

/** Pawn-promotion chooser. Shown when a pawn reaches the last rank. */

import type { Color, PieceSymbol } from "chess.js";
import { PIECE_GLYPH, PIECE_NAME } from "@/lib/glyphs";

const OPTIONS: PieceSymbol[] = ["q", "r", "b", "n"];

export default function PromotionModal({
  color,
  onSelect,
}: {
  color: Color;
  onSelect: (piece: PieceSymbol) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="glass animate-modal-in mx-4 w-full max-w-sm rounded-2xl p-7 text-center">
        <h3 className="font-display text-xl font-bold text-white">Promote pawn</h3>
        <p className="mt-1 text-sm text-white/50">Choose the piece to promote to.</p>
        <div className="mt-6 grid grid-cols-4 gap-3">
          {OPTIONS.map((p) => (
            <button
              key={p}
              onClick={() => onSelect(p)}
              title={PIECE_NAME[p]}
              className="group flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-white/5 py-4 transition hover:-translate-y-1 hover:border-teal/60 hover:bg-teal/10"
            >
              <span className="text-4xl leading-none text-white drop-shadow">
                {PIECE_GLYPH[color][p]}
              </span>
              <span className="text-[11px] text-white/50 group-hover:text-white/80">
                {PIECE_NAME[p]}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
