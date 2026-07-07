"use client";

/** Small floating badge shown while the AI computes its move. */
export default function ThinkingIndicator() {
  return (
    <div className="glass animate-fade-up pointer-events-none absolute left-1/2 top-5 z-20 -translate-x-1/2 rounded-full px-5 py-2.5 shadow-lg">
      <div className="flex items-center gap-3 text-sm font-medium text-white/85">
        <span>AI is thinking</span>
        <span className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-teal"
              style={{ animation: `thinkingDots 1.2s ${i * 0.18}s infinite ease-in-out` }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}
