import { declareDefaultVictory } from "./declare-default-victory";
import { finishLongJobs } from "./finish-long-jobs";
import { runCourtCasesStage } from "./run-court-cases-stage";
import { resolveOrdersAtEndOfWeek, resolveOrdersBeforeFight } from "./resolve-orders-stages";
import { runEndOfWeekUpdates } from "./run-end-of-week-updates";
import { runFightDayStage } from "./run-fight-day-stage";
import { runFinalTournamentStage } from "./run-final-tournament-stage";
import { runManagerOptionsStage } from "./run-manager-options-stage";
import { runPreFightNewsStage } from "./run-pre-fight-news-stage";
import { runVictoryAttemptsStage } from "./run-victory-attempts-stage";
import { setUpNewWeek } from "./set-up-new-week";
import type { WeekStageRunner } from "./week-stage-runner";

// The order of a week. Add a stage here; the loop does not change.
// Each stage sets up the state it uses, so no later stage has to reset it.
export const weekStages: WeekStageRunner[] = [
  setUpNewWeek,
  runManagerOptionsStage,
  resolveOrdersBeforeFight,
  runVictoryAttemptsStage,
  runFinalTournamentStage,
  runPreFightNewsStage,
  declareDefaultVictory,
  runFightDayStage,
  resolveOrdersAtEndOfWeek,
  runCourtCasesStage,
  finishLongJobs,
  runEndOfWeekUpdates,
];
