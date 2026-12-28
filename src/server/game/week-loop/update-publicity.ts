import { weeksPerPointLost } from "@/shared-game-rules/publicity-rules";
import { findManager } from "../find-in-game";
import type { Fighter, GameState } from "../game-state";
import { recordActivity, referToFighter } from "../record-activity";

// Losing costs fame. A fight keeps everybody in it in the public eye, so their fame does not fade for
// a while.
export function updatePublicityAfterFight(
  gameState: GameState,
  fightersInFight: Fighter[],
  winner: Fighter | null,
): void {
  for (const fighter of fightersInFight) {
    fighter.publicityFadesAfterWeek = gameState.weekNumber + weeksPerPointLost;
    const hasLost = winner !== null && fighter.id !== winner.id;
    if (hasLost) losePoint(gameState, fighter, "lost the fight");
  }
}

// Whoever has been neither promoted nor in a fight for a while is slowly forgotten.
export function fadePublicity(gameState: GameState): void {
  for (const fighter of gameState.fighters) {
    if (fighter.isDead || gameState.weekNumber < fighter.publicityFadesAfterWeek) continue;
    fighter.publicityFadesAfterWeek = gameState.weekNumber + weeksPerPointLost;
    losePoint(gameState, fighter, `has been out of the news for ${weeksPerPointLost} weeks`);
  }
}

function losePoint(gameState: GameState, fighter: Fighter, reason: string): void {
  if (fighter.publicity === 0) return;
  fighter.publicity -= 1;
  const manager = findManager(gameState, fighter.managerId);
  if (manager === undefined) return;
  recordActivity(gameState, manager, {
    kind: "result",
    topic: "promote-fighter",
    subject: `${fighter.name} less famous`,
    message: `${fighter.name} ${reason}, so their publicity went down by 1, to ${fighter.publicity}.`,
    people: [referToFighter(fighter)],
  });
}
