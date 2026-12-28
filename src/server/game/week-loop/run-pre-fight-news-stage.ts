import type { Newspaper } from "@/shared-types/game/newspaper";
import type { GameState } from "../game-state";
import { gameSettings } from "../game-settings";
import { recordActivity } from "../record-activity";
import { writeNewspapers } from "../write-newspapers";
import type { StageTools } from "./week-stage-runner";

// Everybody reads the same newspaper at the same time, one after another.
export async function runPreFightNewsStage(
  gameState: GameState,
  { wait, announceGameState }: StageTools,
): Promise<void> {
  const newspapers = writeNewspapers(gameState);
  for (const newspaper of newspapers) keepInActivity(gameState, newspaper);

  for (const newspaper of newspapers) {
    gameState.newspaperOnShow = newspaper;
    gameState.weekStage = "pre-fight-news";
    announceGameState();
    await wait(calculateReadingSeconds(newspaper));
  }
  gameState.newspaperOnShow = null;
}

function keepInActivity(gameState: GameState, { headline, reports }: Newspaper): void {
  for (const manager of gameState.managers) {
    for (const { message } of reports) {
      recordActivity(gameState, manager, {
        kind: "news",
        topic: "news",
        subject: headline,
        message,
      });
    }
  }
}

function calculateReadingSeconds({ reports }: Newspaper): number {
  const { newspaperSeconds, secondsPerFurtherReport } = gameSettings;
  return newspaperSeconds + (reports.length - 1) * secondsPerFurtherReport;
}
