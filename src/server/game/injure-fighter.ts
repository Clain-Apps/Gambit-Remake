import { injuryRules } from "@/shared-game-rules/injury-rules";
import type { Fighter, GameState } from "./game-state";

// Also starts the weeks over for somebody who was injured already.
export function injureFighter({ weekNumber }: GameState, fighter: Fighter): void {
  fighter.condition.isInjured = true;
  fighter.injuredUntilWeek = weekNumber + injuryRules.furtherWeeksInjured;
}
