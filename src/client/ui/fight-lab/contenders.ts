import type { FightCondition, FightEntrant, FighterStats } from "@/fight-simulation/fight-state";

// Who a contender is drawn as: one of these men, or whichever painted man their stats would give them.
export type DrawnAs = "best-match" | "fighter-ash" | "fighter-rook";

export const usualLook: DrawnAs = "fighter-rook";

export const drawnAsLabels: Record<DrawnAs, string> = {
  "fighter-rook": "Rook",
  "fighter-ash": "Ash",
  "best-match": "Closest painted man",
};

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

const averageStats: FighterStats = { strength: 5, fitness: 5, aggression: 5, intelligence: 5 };

// Everybody is average except in one stat, so that a fight shows what each stat does.
const startingFighters: { name: string; stats: Partial<FighterStats> }[] = [
  { name: "Aggressive", stats: { aggression: 10 } },
  { name: "Intelligent", stats: { intelligence: 10 } },
  { name: "Passive", stats: { aggression: 0 } },
  { name: "Stupid", stats: { intelligence: 0 } },
  { name: "Fit", stats: { fitness: 10 } },
  { name: "Unfit", stats: { fitness: 0 } },
  { name: "Strong", stats: { strength: 10 } },
  { name: "Weak", stats: { strength: 0 } },
];

export function createStartingContenders(): FightEntrant[] {
  return startingFighters.map(({ name, stats }, index) => createContender(index, name, stats));
}

export function createContender(
  number: number,
  name = "New fighter",
  stats: Partial<FighterStats> = {},
): FightEntrant {
  return {
    id: `contender-${number}`,
    name,
    stats: { ...averageStats, ...stats },
    condition: { ...freshCondition },
  };
}
