import type { FightSetup } from "@/fight-simulation/fight-state";
import { isBattleRoyale } from "@/shared-game-rules/fight-sizes";
import { gameSettings } from "../game-settings";
import type { Fighter } from "../game-state";

const highestSeed = 2 ** 32;

// Copies the fighters, so that nothing in the fight can change them. The same set-up always gives the
// same fight, so a strange one can be looked into later.
export function setUpFight(fighters: Fighter[]): FightSetup {
  return {
    seed: Math.floor(Math.random() * highestSeed),
    maximumSeconds: isBattleRoyale(fighters.length)
      ? gameSettings.maximumBattleRoyaleSeconds
      : gameSettings.maximumFightSeconds,
    entrants: fighters.map(
      ({
        id,
        name,
        strength,
        fitness,
        intelligence,
        aggression,
        skill,
        exhaustion,
        condition,
      }) => ({
        id,
        name,
        stats: { strength, fitness, intelligence, aggression, skill },
        exhaustion,
        condition: {
          isInjured: condition.isInjured,
          wasAssaulted: condition.wasAssaulted,
          isDoped: condition.isDoped,
          isSick: condition.isSick,
          isHallucinating: condition.isHallucinating,
          isTakingADive: condition.isTakingADive,
        },
      }),
    ),
  };
}
