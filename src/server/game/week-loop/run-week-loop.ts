import type { GameState } from "../game-state";
import { gameSettings } from "../game-settings";
import type { StageTools } from "./week-stage-runner";
import { weekStages } from "./week-stages";

export async function runWeekLoop(gameState: GameState, stageTools: StageTools): Promise<void> {
  while (gameState.weekNumber < gameSettings.maximumWeekNumber) {
    for (const runWeekStage of weekStages) {
      await runWeekStage(gameState, stageTools);
      if (isGameDecided(gameState)) return;
    }
  }
}

function isGameDecided({ victory, managers }: GameState): boolean {
  return victory !== null || managers.every(({ hasGivenUp }) => hasGivenUp);
}
