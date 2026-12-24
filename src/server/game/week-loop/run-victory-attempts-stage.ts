import { cinematicSeconds } from "@/shared-game-rules/cinematic-lengths";
import { readGameTime } from "../game-clock";
import type { GameState } from "../game-state";
import { finishVictoryAttempt } from "../manager-and-employee-abilities/attempt-victory";
import type { StageTools } from "./week-stage-runner";

// Everybody watches each attempt to win. A successful one ends the game, and after a failed one the
// week goes on.
export async function runVictoryAttemptsStage(
  gameState: GameState,
  { wait, announceGameState }: StageTools,
): Promise<void> {
  for (const attempt of gameState.victoryAttempts) {
    gameState.victoryAttemptOnShow = { attempt, startedAt: readGameTime(gameState) };
    gameState.weekStage = "victory-attempt";
    announceGameState();
    await wait(cinematicSeconds[attempt.kind]);
    finishVictoryAttempt(gameState, attempt);
  }
  gameState.victoryAttemptOnShow = null;
}
