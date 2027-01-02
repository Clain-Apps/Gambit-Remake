import { learnableStatLabels } from "@/shared-game-rules/fact-labels";
import { gameContents } from "@/shared-game-rules/game-modes";
import type { FighterFacts, KnownFact, LearnableStatName } from "@/shared-types/game/fighter";
import type { GameMode } from "@/shared-types/game/game-mode";

const statOrder: LearnableStatName[] = [
  "numberOfFights",
  "numberOfWins",
  "skill",
  "strength",
  "fitness",
  "intelligence",
  "aggression",
  "publicity",
];

export type LearnableStat = {
  name: LearnableStatName;
  label: string;
  // Undefined until it has been learned.
  fact: KnownFact<number> | undefined;
};

// Everything about a fighter that is a number to be learned, in the order it is always shown.
export function listLearnableStats(
  { facts, publicity }: { facts: FighterFacts; publicity: number },
  weekNumber: number,
  gameMode: GameMode,
): LearnableStat[] {
  const { hasPublicity } = gameContents[gameMode];
  return statOrder
    .filter((name) => name !== "publicity" || hasPublicity)
    .map((name) => ({
      name,
      label: learnableStatLabels[name],
      // Publicity is the one stat that everybody learns by themselves, every week.
      fact: name === "publicity" ? { value: publicity, observedInWeek: weekNumber } : facts[name],
    }));
}
