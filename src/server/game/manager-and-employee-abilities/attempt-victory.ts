import { calculateTotalSkill } from "@/shared-game-rules/find-people";
import type { VictoryAttempt } from "@/shared-types/game/win-conditions";
import { findManager } from "../find-in-game";
import type { GameState, Manager, ManagerOrder } from "../game-state";
import { identifyManager } from "../identify-manager";
import { publishNews } from "../publish-news";
import { recordActivity } from "../record-activity";
import { findOrderingManager } from "./order-participants";

// Wins unless one rival has both more money and lawyers at least as good.
export function attemptWealthVictory(gameState: GameState, order: ManagerOrder): void {
  const manager = findOrderingManager(gameState, order);
  const lawyerSkill = calculateTotalSkill(manager.employees, "Lawyer");
  const isOutmatched = listRivals(gameState, manager).some(
    (rival) =>
      rival.money > manager.money && calculateTotalSkill(rival.employees, "Lawyer") >= lawyerSkill,
  );
  addVictoryAttempt(gameState, manager, "wealth", !isOutmatched);
}

// Wins with more strength than the average rival still free to fight back.
export function attemptSinisterVictory(gameState: GameState, order: ManagerOrder): void {
  const manager = findOrderingManager(gameState, order);
  const rivalStrengths = listRivals(gameState, manager)
    .filter(({ hasGivenUp, isInJail }) => !hasGivenUp && !isInJail)
    .map(calculateSinisterStrength);
  const totalRivalStrength = rivalStrengths.reduce((total, strength) => total + strength, 0);
  const averageRivalStrength = totalRivalStrength / Math.max(1, rivalStrengths.length);
  const isVictory = calculateSinisterStrength(manager) > averageRivalStrength;
  addVictoryAttempt(gameState, manager, "sinister", isVictory);
}

function listRivals({ managers }: GameState, manager: Manager): Manager[] {
  return managers.filter(({ id }) => id !== manager.id);
}

function calculateSinisterStrength({ employees }: Manager): number {
  return calculateTotalSkill(employees, "Thug") + 2 * calculateTotalSkill(employees, "Hitman");
}

function addVictoryAttempt(
  gameState: GameState,
  manager: Manager,
  kind: VictoryAttempt["kind"],
  isSuccessful: boolean,
): void {
  gameState.victoryAttempts.push({
    id: crypto.randomUUID(),
    kind,
    caller: identifyManager(manager),
    rivals: listRivals(gameState, manager)
      .filter(({ hasGivenUp }) => !hasGivenUp)
      .map(identifyManager),
    isSuccessful,
  });
}

// Once everybody has watched it: the game is won, or the failure makes the news.
export function finishVictoryAttempt(
  gameState: GameState,
  { kind, caller, isSuccessful: isVictory }: VictoryAttempt,
): void {
  const manager = findManager(gameState, caller.id);
  if (manager === undefined) return;
  const attempt = kind === "wealth" ? "Wealth Victory" : "Sinister Victory";
  recordActivity(gameState, manager, {
    kind: isVictory ? "result" : "warning",
    subject: isVictory ? "You won the game" : `${attempt} failed`,
    message: isVictory
      ? `Your ${attempt} succeeded. You have won the game.`
      : `Your ${attempt} failed. The money is gone.`,
  });
  if (isVictory) {
    gameState.victory = { kind, playerId: manager.id, playerName: manager.name };
    return;
  }
  publishNews(
    gameState,
    `${manager.name}'s bid for power fails!`,
    `${manager.name} attempted a ${attempt} and failed.`,
  );
}
