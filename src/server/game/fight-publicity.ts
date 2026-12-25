import { calculateFightBonus } from "@/shared-game-rules/publicity-rules";
import type { Fighter, GameState } from "./game-state";

// Who draws the crowd this week, the most famous first. Nobody comes to see a dead fighter.
export function listFamousFighters({ weekFighters }: GameState): Fighter[] {
  return weekFighters
    .filter(({ isDead, publicity }) => !isDead && publicity > 0)
    .toSorted((first, second) => second.publicity - first.publicity);
}

export function calculateThisWeeksBonus(gameState: GameState): number {
  return calculateFightBonus(listFamousFighters(gameState));
}
