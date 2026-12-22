import type { GameState } from "../game-state";
import { gameSettings } from "../game-settings";
import { recordActivity } from "../record-activity";
import type { StageTools } from "./week-stage-runner";

export async function runPreFightNewsStage(
  gameState: GameState,
  { wait, announceGameState }: StageTools,
): Promise<void> {
  if (gameState.preFightNews.length === 0) return;

  for (const manager of gameState.managers) {
    for (const { headline, message } of gameState.preFightNews) {
      recordActivity(gameState, manager, {
        kind: "news",
        subject: headline,
        message: `${headline} ${message}`,
      });
    }
  }
  gameState.weekStage = "pre-fight-news";
  announceGameState();
  await wait(gameSettings.preFightNewsSeconds);
}
