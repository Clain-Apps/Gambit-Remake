import { gameSettings } from "./game-settings";
import type { GameState } from "./game-state";
import type { StageTools } from "./week-loop/week-stage-runner";

const secondsBetweenChecks = 0.25;

// Holds the first week back until every manager's browser has the pictures it needs, so nobody loses
// decision time to a download. Somebody on a slow connection only holds the others up for so long.
export async function waitForManagersToArrive(
  gameState: GameState,
  { wait, announceGameState }: StageTools,
): Promise<void> {
  gameState.weekStage = "managers-arriving";
  announceGameState();

  let secondsWaited = 0;
  while (
    secondsWaited < gameSettings.maximumArrivalSeconds &&
    !gameState.managers.every(({ hasArrived }) => hasArrived)
  ) {
    await wait(secondsBetweenChecks);
    secondsWaited += secondsBetweenChecks;
  }
}
