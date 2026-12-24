import { countFighterFactsLearned } from "@/shared-game-rules/ability-outcomes";
import { fighterFactLabels } from "@/shared-game-rules/fact-labels";
import { learnFighterFacts } from "../fighter-knowledge";
import type { GameState, ManagerOrder } from "../game-state";
import {
  findOrderingManager,
  findPerformingEmployee,
  findTargetFighter,
} from "./order-participants";
import { reportOnFighter } from "./report-on-fighter";

export function researchFighter(gameState: GameState, order: ManagerOrder): void {
  const manager = findOrderingManager(gameState, order);
  const fighter = findTargetFighter(gameState, order);
  const employee = findPerformingEmployee(gameState, order);

  const learnedNames = learnFighterFacts(
    gameState,
    manager,
    fighter,
    countFighterFactsLearned(employee ?? null),
  );
  reportOnFighter(
    gameState,
    order,
    `Learned: ${fighter.name}`,
    `Learned about ${fighter.name}: ${learnedNames.map((name) => fighterFactLabels[name].toLowerCase()).join(", ")}.`,
  );
}
