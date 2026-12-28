import type { GameState } from "../game-state";
import { recordActivity } from "../record-activity";

// Whoever has done the last week of a long job is free again. A stakeout ends with a report, also when
// there was nothing to see. Trials, murders and drug sales report for themselves.
export function finishLongJobs(gameState: GameState): void {
  for (const manager of gameState.managers) {
    for (const employee of manager.employees) {
      const { job, name } = employee;
      if (job === null || job.lastWeek > gameState.weekNumber) continue;
      employee.job = null;
      const { abilityName, targetName } = job.order;
      if (abilityName !== "do-surveillance") continue;
      recordActivity(gameState, manager, {
        kind: "result",
        topic: "do-surveillance",
        subject: `${targetName}: stakeout over`,
        message:
          job.evidenceFound === 0
            ? `${name} has stopped following ${targetName}, and caught no crimes.`
            : `${name} has stopped following ${targetName}, and caught ${job.evidenceFound} ${job.evidenceFound === 1 ? "crime" : "crimes"}. The evidence is in your file.`,
      });
    }
  }
}
