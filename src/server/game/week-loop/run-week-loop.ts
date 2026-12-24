import type { GameState } from "../game-state";
import type { StageTools } from "./week-stage-runner";
import { weekStages } from "./week-stages";

// Weeks go on until somebody wins, everybody has given up, or the game is stopped.
export async function runWeekLoop(gameState: GameState, stageTools: StageTools): Promise<void> {
  for (;;) {
    for (const runWeekStage of weekStages) {
      await runWeekStage(gameState, stageTools);
      if (isGameDecided(gameState)) return;
    }
  }
}

function isGameDecided({ victory, managers }: GameState): boolean {
  return victory !== null || managers.every(({ hasGivenUp }) => hasGivenUp);
}
