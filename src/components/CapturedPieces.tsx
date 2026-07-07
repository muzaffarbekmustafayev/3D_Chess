"use client";

/** Shows the pieces each side has captured, plus a material advantage badge. */

import type { CapturedPieces as Captured } from "@/lib/chess/chessGame";
import type { Color, PieceSymbol } from "chess.js";
import { PIECE_GLYPH, PIECE_VALUE } from "@/lib/glyphs";

// Order captured pieces strongest-first for a tidy row.
const ORDER: PieceSymbol[] = ["q", "r", "b", "n", "p"];

function sortPieces(list: PieceSymbol[]): PieceSymbol[] {
  return [...list].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
}

function materialScore(list: PieceSymbol[]): number {
  return list.reduce((sum, p) => sum + PIECE_VALUE[p], 0);
}

export default function CapturedPieces({ captured }: { captured: Captured }) {
  // captured.w = black pieces taken by White; render them as black glyphs.
  const advWhite = materialScore(captured.w) - materialScore(captured.b);

  return (
    <div className="space-y-2">
      <Row
        label="White captured"
        pieces={sortPieces(captured.w)}
        glyphColor="b"
        advantage={advWhite > 0 ? advWhite : 0}
      />
      <Row
        label="Black captured"
        pieces={sortPieces(captured.b)}
        glyphColor="w"
        advantage={advWhite < 0 ? -advWhite : 0}
      />
    </div>
  );
}

function Row({
  label,
  pieces,
  glyphColor,
  advantage,
}: {
  label: string;
  pieces: PieceSymbol[];
  glyphColor: Color;
  advantage: number;
}) {
  return (
    <div className="rounded-lg border border-white/5 bg-white/5 px-3 py-2">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-wider text-white/35">{label}</span>
        {advantage > 0 && (
          <span className="rounded-full bg-gold/20 px-2 text-[10px] font-semibold text-gold">
            +{advantage}
          </span>
        )}
      </div>
      <div className="flex min-h-[24px] flex-wrap items-center gap-0.5 text-xl leading-none">
        {pieces.length === 0 ? (
          <span className="text-xs text-white/25">—</span>
        ) : (
          pieces.map((p, i) => (
            <span
              key={`${p}-${i}`}
              className={glyphColor === "w" ? "text-white" : "text-slate-400"}
            >
              {PIECE_GLYPH[glyphColor][p]}
            </span>
          ))
        )}
      </div>
    </div>
  );
}
