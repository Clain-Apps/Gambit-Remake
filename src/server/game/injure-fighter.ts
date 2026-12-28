import { injuryRules } from "@/shared-game-rules/injury-rules";
import { findManager } from "./find-in-game";
import type { Fighter, GameState } from "./game-state";

// Also starts the weeks over for somebody who was injured already.
export function injureFighter(gameState: GameState, fighter: Fighter): void {
  const { weekNumber } = gameState;
  const owner = findManager(gameState, fighter.managerId);
  if (owner !== undefined) owner.record.injuries += 1;
  fighter.condition.isInjured = true;
  fighter.injuredUntilWeek = weekNumber + injuryRules.furtherWeeksInjured;
}
