import { setUpNewWeek } from "./1-new-week-setup/set-up-new-week";
import { runLastWeekReportStage } from "./1b-last-week-report-stage/run-last-week-report-stage";
import { runManagerOptionsStage } from "./2-manager-options-stage/run-manager-options-stage";
import { runPreFightNewsStage } from "./4-pre-fight-news-stage/run-pre-fight-news-stage";
import { runFightDayStage } from "./5-fight-day-stage/run-fight-day-stage";
import { cleanUpEndOfWeek } from "./6-end-of-week-cleanup/clean-up-end-of-week";
import type { WeekStageRunner } from "./week-stage-runner";

// The order of a week. Add a stage here; the loop does not change.
export const weekStages: WeekStageRunner[] = [
  setUpNewWeek,
  runLastWeekReportStage,
  runManagerOptionsStage,
  // Placeholder: 3-process-player-actions goes here once players have actions.
  runPreFightNewsStage,
  runFightDayStage,
  cleanUpEndOfWeek,
];
