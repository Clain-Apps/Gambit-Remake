import { countFighterFactsLearned } from "@/shared-game-rules/ability-outcomes";
import type { GameState, ManagerOrder } from "../game-state";
import {
  findPerformingEmployee,
  findOrderingManager,
  findTargetFighter,
} from "./order-participants";
import { learnFighterFacts } from "../fighter-knowledge";
import { fighterFactLabels } from "@/shared-game-rules/fact-labels";
import { recordActivity, referToFighter } from "../record-activity";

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
  recordActivity(gameState, manager, {
    kind: "result",
    subject: `Learned: ${fighter.name}`,
    message: `Learned about ${fighter.name}: ${learnedNames.map((name) => fighterFactLabels[name].toLowerCase()).join(", ")}.`,
    people: [referToFighter(fighter)],
  });
}
