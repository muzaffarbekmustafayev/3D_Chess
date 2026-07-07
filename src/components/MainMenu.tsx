"use client";

/**
 * Main Menu — the landing screen.
 * Two primary modes: "AI vs Human" and "Human vs Human". Choosing AI opens a
 * compact config step (side + difficulty) before launching the 3D board.
 * Client component because it owns selection state and routing.
 */

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Difficulty } from "@/lib/ai/engine";

type Side = "w" | "b" | "random";

export default function MainMenu() {
  const router = useRouter();
  const [configuring, setConfiguring] = useState(false);
  const [side, setSide] = useState<Side>("w");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");

  const startAi = () => {
    const color = side === "random" ? (Math.random() < 0.5 ? "w" : "b") : side;
    router.push(`/game?mode=ai&color=${color}&difficulty=${difficulty}`);
  };

  const startHuman = () => router.push("/game?mode=human");

  return (
    <main className="relative min-h-[100dvh] w-full flex flex-col items-center justify-center px-5 py-12 overflow-hidden">
      {/* Decorative floating glow orbs */}
      <div className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-teal/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-gold/10 blur-3xl" />

      {/* Hero */}
      <header className="text-center mb-12 animate-fade-up">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs tracking-[0.3em] text-white/60 uppercase">
          ♛ Premium 3D Chess
        </div>
        <h1 className="font-display text-5xl sm:text-7xl font-extrabold leading-none">
          <span className="shimmer-text">ROYAL</span>{" "}
          <span className="text-white">CHESS</span>
        </h1>
        <p className="mt-5 max-w-md mx-auto text-white/55 text-base sm:text-lg">
          Realistic 3D board, cinematic lighting and a thinking AI. Pick your
          battle below.
        </p>
      </header>

      {/* Mode cards */}
      {!configuring ? (
        <div className="grid w-full max-w-3xl gap-5 sm:grid-cols-2 animate-fade-up">
          <ModeCard
            title="AI vs Human"
            subtitle="Challenge the engine"
            icon="🤖"
            accent="teal"
            onClick={() => setConfiguring(true)}
          />
          <ModeCard
            title="Human vs Human"
            subtitle="Play a friend locally"
            icon="⚔️"
            accent="gold"
            onClick={startHuman}
          />
        </div>
      ) : (
        <AiConfig
          side={side}
          difficulty={difficulty}
          onSide={setSide}
          onDifficulty={setDifficulty}
          onBack={() => setConfiguring(false)}
          onStart={startAi}
        />
      )}

      <footer className="mt-14 text-center text-xs text-white/35">
        Next.js · Three.js · TypeScript · chess.js · minimax + alpha-beta
      </footer>
    </main>
  );
}

function ModeCard({
  title,
  subtitle,
  icon,
  accent,
  onClick,
}: {
  title: string;
  subtitle: string;
  icon: string;
  accent: "teal" | "gold";
  onClick: () => void;
}) {
  const ring = accent === "teal" ? "hover:border-teal/60" : "hover:border-gold/60";
  const glow = accent === "teal" ? "group-hover:bg-teal/20" : "group-hover:bg-gold/20";
  return (
    <button
      onClick={onClick}
      className={`group glass relative overflow-hidden rounded-2xl p-8 text-left transition-all duration-300 hover:-translate-y-1 ${ring}`}
    >
      <div
        className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/5 blur-2xl transition-colors ${glow}`}
      />
      <div className="text-5xl mb-5">{icon}</div>
      <h2 className="font-display text-2xl font-bold text-white">{title}</h2>
      <p className="mt-1 text-sm text-white/50">{subtitle}</p>
      <div className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-white/70 group-hover:text-white">
        Play <span className="transition-transform group-hover:translate-x-1">→</span>
      </div>
    </button>
  );
}

function AiConfig({
  side,
  difficulty,
  onSide,
  onDifficulty,
  onBack,
  onStart,
}: {
  side: Side;
  difficulty: Difficulty;
  onSide: (s: Side) => void;
  onDifficulty: (d: Difficulty) => void;
  onBack: () => void;
  onStart: () => void;
}) {
  return (
    <div className="glass w-full max-w-lg rounded-2xl p-7 animate-modal-in">
      <h2 className="font-display text-2xl font-bold text-white mb-1">Configure match</h2>
      <p className="text-sm text-white/50 mb-6">Choose your side and the AI strength.</p>

      <Label>Your side</Label>
      <div className="grid grid-cols-3 gap-2 mb-6">
        <Choice active={side === "w"} onClick={() => onSide("w")}>
          ♔ White
        </Choice>
        <Choice active={side === "b"} onClick={() => onSide("b")}>
          ♚ Black
        </Choice>
        <Choice active={side === "random"} onClick={() => onSide("random")}>
          🎲 Random
        </Choice>
      </div>

      <Label>Difficulty</Label>
      <div className="grid grid-cols-3 gap-2 mb-7">
        <Choice active={difficulty === "easy"} onClick={() => onDifficulty("easy")}>
          Easy
        </Choice>
        <Choice active={difficulty === "medium"} onClick={() => onDifficulty("medium")}>
          Medium
        </Choice>
        <Choice active={difficulty === "hard"} onClick={() => onDifficulty("hard")}>
          Hard
        </Choice>
      </div>

      <div className="flex gap-3">
        <button
          onClick={onBack}
          className="flex-1 rounded-xl border border-white/10 bg-white/5 py-3 text-sm font-medium text-white/70 transition hover:bg-white/10"
        >
          Back
        </button>
        <button
          onClick={onStart}
          className="flex-[2] rounded-xl bg-gradient-to-r from-teal to-emerald-400 py-3 text-sm font-semibold text-slate-900 transition hover:brightness-110"
        >
          Start game →
        </button>
      </div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/40">{children}</p>
  );
}

function Choice({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-xl border py-3 text-sm font-medium transition ${
        active
          ? "border-teal/70 bg-teal/15 text-white"
          : "border-white/10 bg-white/5 text-white/60 hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}
