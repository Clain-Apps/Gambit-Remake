import type { FightCondition, FightEntrant, FighterStats } from "@/fight-simulation/fight-state";

export const statNames: (keyof FighterStats)[] = [
  "strength",
  "fitness",
  "aggression",
  "intelligence",
];

export const conditionLabels: Record<keyof FightCondition, string> = {
  isInjured: "Injured",
  isDoped: "Doped",
  isSick: "Sick",
  isHallucinating: "Hallucinating",
  isTakingADive: "Taking a dive",
};

const freshCondition: FightCondition = {
  isInjured: false,
  isDoped: false,
  isSick: false,
  isHallucinating: false,
  isTakingADive: false,
};

// Exaggerated mixes of stats. They are only starting points: the game has no such types, and these
// characters should come out of the four stats by themselves.
const examples: Record<string, FighterStats> = {
  "Reckless brute": { strength: 9, fitness: 2, aggression: 9, intelligence: 2 },
  Opportunist: { strength: 3, fitness: 8, aggression: 2, intelligence: 9 },
  Predator: { strength: 5, fitness: 5, aggression: 8, intelligence: 9 },
  Coward: { strength: 4, fitness: 4, aggression: 1, intelligence: 2 },
  "Patient heavyweight": { strength: 9, fitness: 4, aggression: 2, intelligence: 9 },
  "Relentless presser": { strength: 3, fitness: 9, aggression: 9, intelligence: 4 },
  Ordinary: { strength: 3, fitness: 3, aggression: 3, intelligence: 5 },
  "Ordinary but clever": { strength: 3, fitness: 3, aggression: 3, intelligence: 10 },
  "Ordinary but stupid": { strength: 3, fitness: 3, aggression: 3, intelligence: 1 },
  "Ordinary but aggressive": { strength: 3, fitness: 3, aggression: 9, intelligence: 5 },
  "Ordinary but passive": { strength: 3, fitness: 3, aggression: 0, intelligence: 5 },
};

export const exampleNames = Object.keys(examples);

export function createContender(exampleName: string, id: string): FightEntrant {
  return {
    id,
    name: exampleName,
    stats: { ...examples[exampleName] },
    condition: { ...freshCondition },
  };
}
