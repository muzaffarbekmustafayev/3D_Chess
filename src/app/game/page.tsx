import GameClient from "@/components/GameClient";
import type { Difficulty } from "@/lib/ai/engine";
import type { Color } from "chess.js";

/**
 * Game route. Parses & validates the search params on the server, then hands a
 * clean, typed config to the (client) GameClient which owns all 3D + state.
 *
 * Rendered dynamically because it depends on the request's search params.
 */
export default async function GamePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; color?: string; difficulty?: string }>;
}) {
  const sp = await searchParams;

  const mode: "ai" | "human" = sp.mode === "ai" ? "ai" : "human";
  const playerColor: Color = sp.color === "b" ? "b" : "w";
  const difficulty: Difficulty =
    sp.difficulty === "easy" || sp.difficulty === "hard" ? sp.difficulty : "medium";

  return <GameClient mode={mode} playerColor={playerColor} difficulty={difficulty} />;
}
