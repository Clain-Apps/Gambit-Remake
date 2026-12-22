import {
  abilityDefinitions,
  describeOrder,
  timingDescriptions,
} from "@/shared-game-rules/ability-definitions";
import { explainOrderBlock } from "@/shared-game-rules/explain-order-block";
import { findPerformer, findTarget, type Target } from "@/shared-game-rules/find-people";
import type { PersonReference } from "@/shared-types/game/activity";
import type { OrderDraft } from "@/shared-types/game/order";
import { createPlayerGameView } from "../create-player-game-view";
import type { GameState, Manager, ManagerOrder } from "../game-state";
import { fileLawsuit } from "../manager-and-employee-abilities/prosecute-manager";
import { resolveOrder } from "../manager-and-employee-abilities/resolve-orders";
import { recordActivity } from "../record-activity";

// Takes payment and records the order. An immediate ability also happens now, and the rest wait.
export function acceptOrder(
  gameState: GameState,
  manager: Manager,
  draft: OrderDraft,
): string | null {
  const gameView = createPlayerGameView(gameState, manager.id);
  const block = explainOrderBlock(gameView, draft);
  if (block !== null) return block.reason;

  const performer = findPerformer(gameView, draft.performerId);
  const target = draft.targetId === null ? undefined : findTarget(gameView, draft.targetId);
  if (performer === undefined) return "They do not work for you.";

  const { moneyCost, timeCost, timing } = abilityDefinitions[draft.abilityName];
  const order: ManagerOrder = {
    ...draft,
    id: crypto.randomUUID(),
    managerId: manager.id,
    performerName: performer.name,
    targetName: target?.name ?? null,
    isResolved: false,
  };

  manager.money -= moneyCost;
  const employee = manager.employees.find(({ id }) => id === draft.performerId);
  (employee ?? manager).actionPoints -= timeCost;
  gameState.orders.push(order);

  recordActivity(gameState, manager, {
    kind: "order",
    subject: describeOrder(draft.abilityName, undefined, target?.name),
    moneyChange: moneyCost > 0 ? -moneyCost : undefined,
    message: [
      `${describeOrder(draft.abilityName, performer, target?.name)}.`,
      draft.abilityName === "offer-contract" && `Offered $${draft.weeklyPay} a week.`,
      moneyCost > 0 && `Paid $${moneyCost}.`,
      timing !== "immediately" && `Happens ${timingDescriptions[timing].toLowerCase()}.`,
    ]
      .filter(Boolean)
      .join(" "),
    people: target && [referToTarget(target)],
  });

  if (draft.abilityName === "prosecute-manager") fileLawsuit(gameState, order);
  if (timing === "immediately") resolveOrder(gameState, order);
  return null;
}

function referToTarget({ kind, id, name, portrait }: Target): PersonReference {
  const personKinds = {
    fighter: "fighter",
    rival: "manager",
    "job-seeker": "professional",
  } as const;
  return { kind: personKinds[kind], id, name, portrait };
}
