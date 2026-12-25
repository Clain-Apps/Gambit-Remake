import type { FightCondition, FighterStats } from "./fight-state";
import { createEntrant, createTestSetup } from "./fighters-for-tests";
import { measureFights, type FighterMeasurement } from "./measure-fights";

// Only for tests. The seeds are fixed, so these never fail by bad luck.
export function measureAgainstOrdinary(
  stats: Partial<FighterStats>,
  condition: Partial<FightCondition> = {},
  opponentCount = 1,
  fightCount = 150,
  exhaustion = 0,
): FighterMeasurement & { winRate: number; drawRate: number } {
  const opponents = ["Adam", "Boris", "Carl"]
    .slice(0, opponentCount)
    .map((name) => createEntrant(name));
  const setup = createTestSetup([
    createEntrant("Tested", stats, condition, exhaustion),
    ...opponents,
  ]);
  const { fighters, draws } = measureFights(setup, fightCount);
  return {
    ...fighters[0],
    winRate: fighters[0].wins / fightCount,
    drawRate: draws / fightCount,
  };
}
