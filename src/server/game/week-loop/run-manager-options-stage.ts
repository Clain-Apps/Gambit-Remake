import { gameSettings } from "../game-settings";
import type { GameState } from "../game-state";
import type { StageTools } from "./week-stage-runner";

export async function runManagerOptionsStage(
  gameState: GameState,
  { wait, announceGameState }: StageTools,
): Promise<void> {
  for (const manager of gameState.managers) manager.isReady = false;
  gameState.managerOptionsSecondsRemaining = gameSettings.managerOptionsSeconds;
  gameState.weekStage = "manager-options";
  announceGameState();

  while (gameState.managerOptionsSecondsRemaining > 0 && !isEveryManagerReady(gameState)) {
    await wait(1);
    gameState.managerOptionsSecondsRemaining -= 1;
    announceGameState();
  }
}

// Nobody waits for a manager who has given up.
function isEveryManagerReady(gameState: GameState): boolean {
  return gameState.managers.every(({ isReady, hasGivenUp }) => isReady || hasGivenUp);
}
