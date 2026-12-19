import type { GameState } from "@/shared-types/game/game-state";
import { gameSettings } from "../../game-settings/game-settings";
import type { StageTools } from "../week-stage-runner";

export async function runLastWeekReportStage(
  gameState: GameState,
  { wait, announceGameState }: StageTools,
): Promise<void> {
  if (gameState.pastFights.length === 0) return;

  gameState.weekStage = "last-week-report";
  announceGameState();
  await wait(gameSettings.lastWeekReportSeconds);
}
