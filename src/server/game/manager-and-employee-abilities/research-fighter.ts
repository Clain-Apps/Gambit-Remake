import type { Employee } from "@/shared-types/game/employee";
import type { GameState, ManagerOrder } from "../game-state";
import {
  findPerformingEmployee,
  findOrderingManager,
  findTargetFighter,
} from "./order-participants";
import { learnFighterFacts } from "../fighter-knowledge";
import { fighterFactLabels } from "@/shared-game-rules/fact-labels";
import { recordActivity, referToFighter } from "../record-activity";

const factsLearnedByManager = 4;
const factsLearnedByScout = 3;
const factsLearnedByAgent = 5;

export function researchFighter(gameState: GameState, order: ManagerOrder): void {
  const manager = findOrderingManager(gameState, order);
  const fighter = findTargetFighter(gameState, order);
  const employee = findPerformingEmployee(gameState, order);

  const learnedNames = learnFighterFacts(gameState, manager, fighter, countLearnedFacts(employee));
  recordActivity(gameState, manager, {
    kind: "result",
    subject: `Learned: ${fighter.name}`,
    message: `Learned about ${fighter.name}: ${learnedNames.map((name) => fighterFactLabels[name].toLowerCase()).join(", ")}.`,
    people: [referToFighter(fighter)],
  });
}

function countLearnedFacts(employee: Employee | undefined): number {
  if (employee === undefined) return factsLearnedByManager;
  const base = employee.profession === "Private Agent" ? factsLearnedByAgent : factsLearnedByScout;
  return base + employee.skill;
}
