import { gameSettings } from "../game-settings";
import type { GameState } from "../game-state";
import type { StageTools } from "./week-stage-runner";

export async function runManagerOptionsStage(
  gameState: GameState,
  { wait, announceGameState }: StageTools,
): Promise<void> {
  for (const player of gameState.players) player.isReady = false;
  gameState.managerOptionsSecondsRemaining = gameSettings.managerOptionsSeconds;
  gameState.weekStage = "manager-options";
  announceGameState();

  while (gameState.managerOptionsSecondsRemaining > 0 && !isEveryPlayerReady(gameState)) {
    await wait(1);
    gameState.managerOptionsSecondsRemaining -= 1;
    announceGameState();
  }
}

function isEveryPlayerReady(gameState: GameState): boolean {
  return gameState.players.every((player) => player.isReady);
}
