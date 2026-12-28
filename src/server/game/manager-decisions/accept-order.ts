import {
  abilityDefinitions,
  describeOrder,
  timingDescriptions,
} from "@/shared-game-rules/ability-definitions";
import { explainOrderBlock } from "@/shared-game-rules/explain-order-block";
import {
  calculatePrice,
  describeDuration,
  listContractExtensions,
} from "@/shared-game-rules/long-jobs";
import { findPerformer, findTarget, type Target } from "@/shared-game-rules/find-people";
import type { PersonReference } from "@/shared-types/game/activity";
import type { OrderDraft } from "@/shared-types/game/order";
import { createPlayerGameView } from "../create-player-game-view";
import type { GameState, Manager, ManagerOrder } from "../game-state";
import { resolveOrder } from "../manager-and-employee-abilities/resolve-orders";
import {
  extendContractsForOrder,
  startLongJob,
} from "../manager-and-employee-abilities/start-long-job";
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

  const { timeCost, timing } = abilityDefinitions[draft.abilityName];
  const order: ManagerOrder = {
    ...draft,
    id: crypto.randomUUID(),
    managerId: manager.id,
    performerName: performer.name,
    targetName: target?.name ?? null,
    isResolved: false,
  };

  const duration = describeDuration(draft.abilityName);
  const price = calculatePrice(manager.employees, draft.abilityName, draft.performerId);
  const extensions = listContractExtensions(
    manager.employees,
    draft.abilityName,
    draft.performerId,
  );
  manager.money -= price;
  extendContractsForOrder(manager, order);
  startLongJob(gameState, manager, order);
  const employee = manager.employees.find(({ id }) => id === draft.performerId);
  (employee ?? manager).actionPoints -= timeCost;
  gameState.orders.push(order);

  recordActivity(gameState, manager, {
    kind: "order",
    topic: draft.abilityName,
    subject: describeOrder(draft.abilityName, undefined, target?.name),
    moneyChange: price > 0 ? -price : undefined,
    message: [
      `${describeOrder(draft.abilityName, performer, target?.name)}.`,
      draft.abilityName === "offer-contract" && `Offered $${draft.weeklyPay} a week.`,
      price > 0 && `Paid $${price}.`,
      ...extensions.map(
        ({ name, furtherWeeks, cost }) =>
          `$${cost} of that keeps ${name} for ${furtherWeeks} more ${furtherWeeks === 1 ? "week" : "weeks"}.`,
      ),
      duration !== null && `${duration}: see the schedule.`,
      duration === null &&
        timing !== "immediately" &&
        `Happens ${timingDescriptions[timing].toLowerCase()}.`,
    ]
      .filter(Boolean)
      .join(" "),
    people: target && [referToTarget(target)],
  });

  const { orderCounts } = manager.record;
  orderCounts[draft.abilityName] = (orderCounts[draft.abilityName] ?? 0) + 1;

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
