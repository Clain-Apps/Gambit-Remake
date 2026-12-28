import { findManager } from "../find-in-game";
import { rememberFormerFighter } from "../fighter-knowledge";
import type { Fighter, GameState } from "../game-state";
import { recordActivity, referToFighter } from "../record-activity";

// Removes only this fighter. (The original game also removed unrelated fighters by mistake.)
export function killFighter(gameState: GameState, fighter: Fighter, howHeDied: string): void {
  const owner = findManager(gameState, fighter.managerId);
  if (owner !== undefined) {
    rememberFormerFighter(gameState, owner, fighter);
    owner.record.fightersLost += 1;
    recordActivity(gameState, owner, {
      kind: "warning",
      topic: "murder-fighter",
      subject: `${fighter.name} died`,
      message: `Your fighter ${fighter.name} ${howHeDied}.`,
      people: [referToFighter(fighter)],
    });
  }
  fighter.isDead = true;
  fighter.managerId = null;
  fighter.contract = null;
  fighter.requestedContract = null;
}
