import type { FightCondition, FightEntrant, FighterStats } from "@/fight-simulation/fight-state";
import type { FighterPortrait } from "@/shared-types/game/portrait";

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

// The closest painted body for every physique. Each row is a size, from the smallest to the largest,
// and goes from the least toned to the most. Only five bodies are painted, so neighbours share one.
const bodiesBySizeAndTone: FighterPortrait[][] = [
  ["fighter-teal", "fighter-teal", "fighter-teal", "fighter-topknot", "fighter-topknot"],
  ["fighter-teal", "fighter-teal", "fighter-teal", "fighter-topknot", "fighter-topknot"],
  ["fighter-curls", "fighter-curls", "fighter-curls", "fighter-topknot", "fighter-topknot"],
  ["fighter-copper", "fighter-copper", "fighter-violet", "fighter-violet", "fighter-violet"],
  ["fighter-copper", "fighter-copper", "fighter-violet", "fighter-violet", "fighter-violet"],
];

// Strength decides how large a contender looks, and fitness how toned.
export function choosePortraitForStats({
  strength,
  fitness,
}: Pick<FighterStats, "strength" | "fitness">): FighterPortrait {
  return bodiesBySizeAndTone[readPhysiqueStep(strength)][readPhysiqueStep(fitness)];
}

// Five steps, from 0 to 4. A stat of 5 is the middle one, and 9 or more is the highest.
export function readPhysiqueStep(stat: number): number {
  return [2, 4, 7, 9].filter((start) => stat >= start).length;
}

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
