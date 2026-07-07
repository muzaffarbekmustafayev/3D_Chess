"use client"; // error boundaries must be client components

import { useRouter } from "next/navigation";

export default function GameError({ reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  return (
    <div className="flex h-[100dvh] w-full flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="text-5xl">♟️</div>
      <h2 className="font-display text-2xl font-bold text-white">Something went wrong</h2>
      <p className="max-w-sm text-sm text-white/55">
        The 3D board failed to load. Try again, or head back to the menu.
      </p>
      <div className="flex gap-3">
        <button
          onClick={() => router.push("/")}
          className="rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/75 transition hover:bg-white/10"
        >
          Main menu
        </button>
        <button
          onClick={reset}
          className="rounded-xl bg-gradient-to-r from-teal to-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
