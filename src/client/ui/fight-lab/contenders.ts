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

// The body that suits a contender's stats, so that how strong and fit they are can be seen. The limits
// for strong and fast are the ones the simulation uses for how far somebody reaches.
export function choosePortraitForStats({
  strength,
  fitness,
}: Pick<FighterStats, "strength" | "fitness">): FighterPortrait {
  if (strength > 5 && strength >= fitness) return fitness < 3 ? "fighter-copper" : "fighter-violet";
  if (fitness > 5) return "fighter-topknot";
  return strength < 3 ? "fighter-teal" : "fighter-curls";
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
