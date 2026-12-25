import {
  battleRoyaleRules,
  countFightersInWeek,
  isBattleRoyale,
} from "@/shared-game-rules/fight-sizes";
import { happensWithPercentage } from "../chance";
import type { GameState } from "../game-state";
import { publishFightNews } from "../publish-news";

// Sometimes a battle royale, though never two weeks in a row.
export function chooseFightSize(weekNumber: number, fighterCountTheWeekBefore: number): number {
  const { fighterCount, firstWeek, percentageEachWeek } = battleRoyaleRules;
  const canBeBattleRoyale = weekNumber >= firstWeek && !isBattleRoyale(fighterCountTheWeekBefore);
  return canBeBattleRoyale && happensWithPercentage(percentageEachWeek)
    ? fighterCount
    : countFightersInWeek(weekNumber);
}

export function announceBattleRoyale(gameState: GameState): void {
  const [nextFight] = gameState.upcomingFights;
  if (!isBattleRoyale(nextFight.fighterCount)) return;
  publishFightNews(
    gameState,
    "battle-royale-announced",
    "Battle royale!",
    `Next week ${nextFight.fighterCount} fighters go in and one walks out. Winning bets pay double.`,
  );
}
