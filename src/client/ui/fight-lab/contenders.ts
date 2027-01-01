import { findFighterLook } from "@/client/ui/in-game/fighter-art/find-fighter-look";
import { chooseBodyForStats } from "@/shared-game-rules/fighter-physique";
import {
  blenderFighters,
  fighterGenerations,
  type BlenderFighter,
  type FighterGeneration,
  type FighterLook,
} from "@/shared-types/game/fighter-look";
import type {
  FightCondition,
  FightEntrant,
  FightSetup,
  FighterStats,
} from "@/fight-simulation/fight-state";

// A saved fighter, which is the latest way of drawing them, or one of the older ways.
export type ContenderModel = BlenderFighter | Exclude<FighterGeneration, "blender-model">;

export type Contender = FightEntrant & { model: ContenderModel };

export type LabFight = Omit<FightSetup, "entrants"> & { entrants: Contender[] };

// The saved fighters first, then the older ways from the newest back.
export const contenderModels: ContenderModel[] = [
  ...blenderFighters,
  ...fighterGenerations.filter((generation) => generation !== "blender-model").toReversed(),
];

export const statNames: (keyof FighterStats)[] = [
  "strength",
  "fitness",
  "aggression",
  "intelligence",
  "skill",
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

const averageStats: FighterStats = {
  strength: 5,
  fitness: 5,
  aggression: 5,
  intelligence: 5,
  skill: 5,
};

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
  { name: "Skilled", stats: { skill: 10 } },
  { name: "Clumsy", stats: { skill: 0 } },
];

export function lookOfContender({ id, stats, model }: Contender): FighterLook {
  const look = { ...findFighterLook(id, null), body: chooseBodyForStats(stats) };
  return isBlenderFighter(model)
    ? { ...look, generation: "blender-model", character: model }
    : { ...look, generation: model };
}

function isBlenderFighter(model: ContenderModel): model is BlenderFighter {
  return (blenderFighters as readonly string[]).includes(model);
}

export function createStartingContenders(): Contender[] {
  return startingFighters.map(({ name, stats }, index) => createContender(index, name, stats));
}

export function createContender(
  number: number,
  name = "New fighter",
  stats: Partial<FighterStats> = {},
): Contender {
  return {
    id: `contender-${number}`,
    name,
    // Everybody starts as somebody different.
    model: blenderFighters[number % blenderFighters.length],
    stats: { ...averageStats, ...stats },
    exhaustion: 0,
    condition: { ...freshCondition },
  };
}
