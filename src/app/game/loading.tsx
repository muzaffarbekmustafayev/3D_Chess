/** Suspense fallback while the dynamic game route resolves. */
export default function GameLoading() {
  return (
    <div className="flex h-[100dvh] w-full flex-col items-center justify-center gap-5">
      <div className="h-12 w-12 animate-spin rounded-full border-2 border-white/10 border-t-teal" />
      <p className="font-display text-lg text-white/70">Setting up the board…</p>
    </div>
  );
}
