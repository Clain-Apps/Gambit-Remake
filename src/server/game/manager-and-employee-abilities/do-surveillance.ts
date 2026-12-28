import type { Employee } from "@/shared-types/game/employee";
import type { Crime, Evidence } from "@/shared-types/game/manager-office";
import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { calculateChanceToNoticeCrime } from "@/shared-game-rules/ability-outcomes";
import { happensWithPercentage } from "../chance";
import { findFighter, findManager } from "../find-in-game";
import type { GameState, Manager, ManagerOrder, Watcher } from "../game-state";
import { recordActivity, referToManager } from "../record-activity";
import { findOrderingManager } from "./order-participants";

// Lasts until the week ends. Any number of agents can watch the same person.
export function watchTarget(
  gameState: GameState,
  manager: Manager,
  agent: Employee,
  targetId: string | null,
): void {
  const watched = findFighter(gameState, targetId)?.condition ?? findManager(gameState, targetId);
  watched?.watchers.push({ managerId: manager.id, agentId: agent.id });
}

// Gives anyone watching the criminal or the victim a chance to collect evidence. A manager with more
// than one agent on it still gets it only once.
export function exposeCrimeToWatchers(
  gameState: GameState,
  order: ManagerOrder,
  crime: Crime,
): void {
  const criminal = findOrderingManager(gameState, order);
  const victim = findFighter(gameState, order.targetId);
  const managersWithEvidence = new Set<string>();
  for (const watcher of [...criminal.watchers, ...(victim?.condition.watchers ?? [])]) {
    if (managersWithEvidence.has(watcher.managerId)) continue;
    if (collectEvidence(gameState, order, crime, watcher)) {
      managersWithEvidence.add(watcher.managerId);
    }
  }
}

function collectEvidence(
  gameState: GameState,
  order: ManagerOrder,
  crime: Crime,
  { managerId, agentId }: Watcher,
): boolean {
  // Evidence against yourself is no use to anyone.
  if (managerId === order.managerId) return false;
  const watchingManager = findManager(gameState, managerId);
  const agent = watchingManager?.employees.find(({ id }) => id === agentId);
  if (watchingManager === undefined || agent === undefined) return false;
  if (!happensWithPercentage(calculateChanceToNoticeCrime(agent.skill))) return false;

  const accused = findOrderingManager(gameState, order);
  const evidence: Evidence = {
    id: crypto.randomUUID(),
    accusedId: accused.id,
    accusedName: accused.name,
    crime,
    weekNumber: gameState.weekNumber,
    description: describeCrime(order, crime, accused.name),
  };
  watchingManager.evidence.push(evidence);
  if (agent.job !== null) agent.job.evidenceFound += 1;
  recordActivity(gameState, watchingManager, {
    kind: "result",
    topic: "do-surveillance",
    subject: `Evidence: ${accused.name}`,
    message: `${agent.name} caught a crime. ${evidence.description} This is now in your evidence file.`,
    people: [referToManager(accused)],
  });
  return true;
}

function describeCrime(order: ManagerOrder, crime: Crime, accusedName: string): string {
  const criminal =
    order.performerId === order.managerId
      ? accusedName
      : `${order.performerName}, who works for ${accusedName},`;
  const victim = order.targetName === null ? "" : ` on ${order.targetName}`;
  return `${criminal} was seen doing "${abilityDefinitions[crime].label}"${victim}.`;
}
