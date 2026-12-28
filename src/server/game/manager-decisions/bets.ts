import { betSizeLabels, calculateStake } from "@/shared-game-rules/betting-rules";
import type { Bet } from "@/shared-types/game/manager-command";
import type { GameState, Manager } from "../game-state";
import { recordActivity, referToFighter } from "../record-activity";

// No money changes hands until the fight ends. Placing a bet replaces any earlier one.
export function placeBet(
  gameState: GameState,
  manager: Manager,
  { fighterId, size }: Bet,
): string | null {
  const fighter = gameState.weekFighters.find(({ id }) => id === fighterId);
  if (fighter === undefined) return "That fighter is not in this week's fight.";
  if (calculateStake(manager.money, size) === 0) return "You do not have enough money to bet.";
  if (manager.bet?.fighterId === fighterId && manager.bet.size === size) return null;

  const verb = manager.bet === null ? "Placed" : "Changed to";
  manager.bet = { fighterId, size };
  recordActivity(gameState, manager, {
    kind: "order",
    topic: "bet",
    subject: `${betSizeLabels[size]} on ${fighter.name}`,
    message: `${verb} a ${betSizeLabels[size].toLowerCase()} bet on ${fighter.name}. The stake is taken when the fight ends.`,
    people: [referToFighter(fighter)],
  });
  return null;
}

export function removeBet(gameState: GameState, manager: Manager): string | null {
  const fighter = gameState.weekFighters.find(({ id }) => id === manager.bet?.fighterId);
  if (fighter === undefined) return null;
  manager.bet = null;
  recordActivity(gameState, manager, {
    kind: "order",
    topic: "bet",
    subject: `${fighter.name} bet off`,
    message: `Removed your bet on ${fighter.name}.`,
    people: [referToFighter(fighter)],
  });
  return null;
}
