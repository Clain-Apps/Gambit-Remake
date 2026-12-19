import type { GameState } from "@/shared-types/game/game-state";
import type { StageTools } from "../week-stage-runner";

export async function runManagerOptionsStage(
  gameState: GameState,
  { wait, announceGameState }: StageTools,
): Promise<void> {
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
