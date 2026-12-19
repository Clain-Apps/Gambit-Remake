import { runFightDayStage } from "./run-fight-day-stage";
import { runLastWeekReportStage } from "./run-last-week-report-stage";
import { runManagerOptionsStage } from "./run-manager-options-stage";
import { runPreFightNewsStage } from "./run-pre-fight-news-stage";
import { setUpNewWeek } from "./set-up-new-week";
import type { WeekStageRunner } from "./week-stage-runner";

// The order of a week. Add a stage here; the loop does not change.
// Each stage sets up the state it uses, so no later stage has to reset it.
export const weekStages: WeekStageRunner[] = [
  setUpNewWeek,
  runLastWeekReportStage,
  runManagerOptionsStage,
  // Placeholder: processing player actions goes here once players have actions.
  runPreFightNewsStage,
  runFightDayStage,
  // Placeholder: end of week updates go here once there are winnings, wages and contracts.
];
