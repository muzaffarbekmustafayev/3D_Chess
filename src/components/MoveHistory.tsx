"use client";

/** Scrollable move list, paired into full moves (e.g. "1. e4 e5"). */

import { useEffect, useRef } from "react";
import { toMoveRows } from "@/lib/chess/chessGame";

export default function MoveHistory({ history }: { history: string[] }) {
  const rows = toMoveRows(history);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Keep the latest move in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [history.length]);

  return (
    <div
      ref={scrollRef}
      className="max-h-44 overflow-y-auto rounded-lg border border-white/5 bg-black/20 p-1 text-sm lg:max-h-56"
    >
      {rows.length === 0 ? (
        <p className="px-2 py-3 text-center text-xs text-white/30">No moves yet</p>
      ) : (
        <ol className="space-y-0.5">
          {rows.map((r) => (
            <li
              key={r.no}
              className="grid grid-cols-[2rem_1fr_1fr] items-center gap-1 rounded px-2 py-1 odd:bg-white/[0.03]"
            >
              <span className="text-xs text-white/30">{r.no}.</span>
              <span className="font-medium text-white/85">{r.white}</span>
              <span className="font-medium text-white/65">{r.black ?? ""}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
