import { findFighterLook } from "@/client/ui/in-game/fighter-art/find-fighter-look";
import { chooseBodyForStats } from "@/shared-game-rules/fighter-physique";
import {
  blenderFighters,
  fighterGenerations,
  type FighterLook,
} from "@/shared-types/game/fighter-look";
import type { FightCondition, FightEntrant, FighterStats } from "@/fight-simulation/fight-state";

export const statNames: (keyof FighterStats)[] = [
  "strength",
  "fitness",
  "aggression",
  "intelligence",
];

export const conditionLabels: Record<keyof FightCondition, string> = {
  isInjured: "Injured",
  wasAssaulted: "Marks of an assault",
  isDoped: "Doped",
  isSick: "Sick",
  isHallucinating: "Hallucinating",
  isTakingADive: "Taking a dive",
};

const freshCondition: FightCondition = {
  isInjured: false,
  wasAssaulted: false,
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

export function lookOfContender({ id, stats }: FightEntrant): FighterLook {
  // One of each generation of art, going round.
  const number = Number(id.split("-").pop()) || 0;
  const generation = fighterGenerations[number % fighterGenerations.length];
  const character = blenderFighters[number % blenderFighters.length];
  return { ...findFighterLook(id, null), generation, character, body: chooseBodyForStats(stats) };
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
    exhaustion: 0,
    condition: { ...freshCondition },
  };
}
