import { countFighterFactsLearned } from "@/shared-game-rules/ability-outcomes";
import { factNames, type FactName } from "./introduction-fights";

// As in a real game: three actions a week, and each teaches so many facts, chosen by chance.
export const actionsPerWeek = 3;

// What a player says would have helped is learned first, so that research answers their own question.
export type Curiosity = "body" | "mind" | "record";
const factsByCuriosity: Record<Curiosity, FactName[]> = {
  body: ["strength", "fitness"],
  mind: ["intelligence", "aggression", "skill"],
  record: ["numberOfFights", "numberOfWins"],
};

export function learnFacts(
  knownFacts: FactName[],
  curiosity: Curiosity | null,
  readChance: () => number = Math.random,
): FactName[] {
  const unknownFacts = factNames.filter((name) => !knownFacts.includes(name));
  const wanted = curiosity === null ? [] : factsByCuriosity[curiosity];
  const learnedFirst = unknownFacts.filter((name) => wanted.includes(name));
  const others = unknownFacts
    .filter((name) => !wanted.includes(name))
    .map((name) => ({ name, order: readChance() }))
    .toSorted((first, second) => first.order - second.order)
    .map(({ name }) => name);
  return [...knownFacts, ...[...learnedFirst, ...others].slice(0, countFighterFactsLearned(null))];
}
