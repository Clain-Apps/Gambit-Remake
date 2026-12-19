import type { GameState } from "../game-state";
import { gameSettings } from "../game-settings";
import type { StageTools } from "./week-stage-runner";

export async function runPreFightNewsStage(
  gameState: GameState,
  { wait, announceGameState }: StageTools,
): Promise<void> {
  if (gameState.preFightNews.length === 0) return;

  gameState.weekStage = "pre-fight-news";
  announceGameState();
  await wait(gameSettings.preFightNewsSeconds);
}
