import { calculateCourtCaseSeconds } from "@/shared-game-rules/cinematic-lengths";
import { readGameTime } from "../game-clock";
import type { GameState } from "../game-state";
import { decideTrial, listDueLawsuits } from "./hold-trials";
import type { StageTools } from "./week-stage-runner";

// Everybody watches each lawsuit that is due being tried, and then it takes effect.
export async function runCourtCasesStage(
  gameState: GameState,
  { wait, announceGameState }: StageTools,
): Promise<void> {
  for (const lawsuit of listDueLawsuits(gameState)) {
    const trial = decideTrial(gameState, lawsuit);
    if (trial === null) continue;
    gameState.courtCaseOnShow = { courtCase: trial.courtCase, startedAt: readGameTime(gameState) };
    gameState.weekStage = "court-case";
    announceGameState();
    await wait(calculateCourtCaseSeconds(trial.courtCase.charges.length));
    trial.deliverVerdict();
  }
  gameState.courtCaseOnShow = null;
}
