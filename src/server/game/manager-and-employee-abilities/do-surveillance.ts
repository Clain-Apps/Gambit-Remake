import type { Crime, Evidence } from "@/shared-types/game/manager-office";
import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { calculateChanceToNoticeCrime } from "@/shared-game-rules/ability-outcomes";
import { happensWithPercentage } from "../chance";
import { findFighter, findManager } from "../find-in-game";
import type { GameState, ManagerOrder, Watcher } from "../game-state";
import { recordActivity, referToManager } from "../record-activity";
import { findOrderingManager, findPerformingEmployee } from "./order-participants";

// Like the original game, only the last agent sent to watch somebody counts.
export function doSurveillance(gameState: GameState, order: ManagerOrder): void {
  const watched =
    findFighter(gameState, order.targetId)?.condition ?? findManager(gameState, order.targetId);
  if (watched === undefined) return;

  watched.watcher = {
    managerId: order.managerId,
    agentName: order.performerName,
    agentSkill: findPerformingEmployee(gameState, order)?.skill ?? 0,
  };
  recordActivity(gameState, findOrderingManager(gameState, order), {
    kind: "result",
    subject: `Watching ${order.targetName}`,
    message: `${order.performerName} is watching ${order.targetName} this week. Any evidence will be reported here.`,
  });
}

// Gives anyone watching the criminal or the victim a chance to collect evidence.
export function exposeCrimeToWatchers(
  gameState: GameState,
  order: ManagerOrder & { abilityName: Crime },
): void {
  const criminal = findOrderingManager(gameState, order);
  const victim = findFighter(gameState, order.targetId);
  for (const watcher of [criminal.watcher, victim?.condition.watcher]) {
    if (watcher) collectEvidence(gameState, order, watcher);
  }
}

function collectEvidence(
  gameState: GameState,
  order: ManagerOrder & { abilityName: Crime },
  watcher: Watcher,
): void {
  // Evidence against yourself is no use to anyone.
  if (watcher.managerId === order.managerId) return;
  if (!happensWithPercentage(calculateChanceToNoticeCrime(watcher.agentSkill))) {
    return;
  }
  const watchingManager = findManager(gameState, watcher.managerId);
  if (watchingManager === undefined) return;

  const accused = findOrderingManager(gameState, order);
  const evidence: Evidence = {
    id: crypto.randomUUID(),
    accusedId: accused.id,
    accusedName: accused.name,
    crime: order.abilityName,
    weekNumber: gameState.weekNumber,
    description: describeCrime(order, accused.name),
  };
  watchingManager.evidence.push(evidence);
  recordActivity(gameState, watchingManager, {
    kind: "result",
    subject: `Evidence: ${accused.name}`,
    message: `${watcher.agentName} caught a crime. ${evidence.description} This is now in your evidence file.`,
    people: [referToManager(accused)],
  });
}

function describeCrime(order: ManagerOrder, accusedName: string): string {
  const criminal =
    order.performerId === order.managerId
      ? accusedName
      : `${order.performerName}, who works for ${accusedName},`;
  const victim = order.targetName === null ? "" : ` on ${order.targetName}`;
  return `${criminal} was seen doing "${abilityDefinitions[order.abilityName].label}"${victim}.`;
}
