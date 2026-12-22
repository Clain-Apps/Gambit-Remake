import { rivalFactLabels } from "@/shared-game-rules/fact-labels";
import type { RivalFactName, RivalFactValues } from "@/shared-types/game/manager-office";
import { identifyFighter } from "../create-player-game-view";
import { listFightersOfManager } from "../find-in-game";
import type { GameState, Manager, ManagerOrder } from "../game-state";
import { recordActivity, referToManager } from "../record-activity";
import { shuffle } from "../shuffle";
import {
  findOrderingManager,
  findPerformingEmployee,
  findTargetManager,
} from "./order-participants";

const recentActivityLength = 5;

export function investigateManager(gameState: GameState, order: ManagerOrder): void {
  const manager = findOrderingManager(gameState, order);
  const rival = findTargetManager(gameState, order);
  const knownFacts = manager.rivalFacts.get(rival.id) ?? {};
  const currentValues = readRivalFacts(gameState, rival);

  const learnableNames = (Object.keys(currentValues) as RivalFactName[]).filter(
    (name) => knownFacts[name]?.observedInWeek !== gameState.weekNumber,
  );
  const learnedNames = shuffle(learnableNames).slice(
    0,
    findPerformingEmployee(gameState, order)?.skill ?? 0,
  );
  const learnedFacts = Object.fromEntries(
    learnedNames.map((name) => [
      name,
      { value: currentValues[name], observedInWeek: gameState.weekNumber },
    ]),
  );
  manager.rivalFacts.set(rival.id, { ...knownFacts, ...learnedFacts });

  recordActivity(gameState, manager, {
    kind: "result",
    subject: `Learned: ${rival.name}`,
    message: `${order.performerName} found out about ${rival.name}: ${learnedNames.map((name) => rivalFactLabels[name].toLowerCase()).join(", ")}.`,
    people: [referToManager(rival)],
  });
}

// Copies, because what was learned must not follow later changes.
function readRivalFacts(gameState: GameState, rival: Manager): RivalFactValues {
  return {
    money: rival.money,
    debt: rival.loan?.debt ?? 0,
    employees: rival.employees.map(({ id, name, portrait, profession, skill }) => ({
      id,
      name,
      portrait,
      profession,
      skill,
    })),
    fighters: listFightersOfManager(gameState, rival.id).map(identifyFighter),
    evidence: rival.evidence.map(({ description }) => description),
    recentActivity: rival.activity.slice(-recentActivityLength).map(({ message }) => message),
  };
}
