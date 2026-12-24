import { battleRoyaleRules } from "@/shared-game-rules/fight-sizes";
import { happensWithPercentage } from "../chance";
import type { GameState } from "../game-state";
import { publishFightNews } from "../publish-news";

// Sometimes promises a battle royale for next week, though never two weeks in a row.
export function planBattleRoyales(gameState: GameState): void {
  const { weekNumber, battleRoyaleWeek } = gameState;
  const { fighterCount, firstWeekToAnnounce, percentageEachWeek } = battleRoyaleRules;
  if (weekNumber < firstWeekToAnnounce || battleRoyaleWeek === weekNumber) return;
  if (!happensWithPercentage(percentageEachWeek)) return;
  gameState.battleRoyaleWeek = weekNumber + 1;
  publishFightNews(
    gameState,
    "battle-royale-announced",
    "Battle royale!",
    `Next week ${fighterCount} fighters go in and one walks out. Winning bets pay double.`,
  );
}
