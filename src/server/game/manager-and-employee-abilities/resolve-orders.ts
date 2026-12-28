import { abilityDefinitions, type AbilityTiming } from "@/shared-game-rules/ability-definitions";
import type { AbilityName } from "@/shared-types/game/order";
import { findFighter } from "../find-in-game";
import type { GameState, ManagerOrder } from "../game-state";
import { recordActivity } from "../record-activity";
import { assaultFighter } from "./assault-fighter";
import { announceVictoryAttempt } from "./attempt-victory";
import { carryOnFollowing } from "./carry-on-following";
import { dopeFighter } from "./dope-fighter";
import { giveUp } from "./give-up";
import { guardFighter } from "./guard-fighter";
import { investigateManager } from "./investigate-manager";
import { answerContractOffers } from "./offer-contract";
import { findOrderingManager, findPerformingEmployee } from "./order-participants";
import { poisonFighter } from "./poison-fighter";
import { promoteFighter } from "./promote-fighter";
import { prosecuteManager } from "./prosecute-manager";
import { researchFighter } from "./research-fighter";
import { carryOnDrugSales } from "./sell-drugs";
import { takeADive } from "./take-a-dive";
import { trainFighter } from "./train-fighter";

// Does one accepted order. The rules were checked when the order was accepted.
type ResolveOrder = (gameState: GameState, order: ManagerOrder) => void;

// Contract offers are missing because competing offers are answered together, and the others because
// they go on for weeks: see carry-on-following.ts and sell-drugs.ts.
type ResolvedElsewhere = "offer-contract" | "do-surveillance" | "murder-fighter" | "sell-drugs";
const resolvedElsewhere: AbilityName[] = [
  "offer-contract",
  "do-surveillance",
  "murder-fighter",
  "sell-drugs",
] satisfies ResolvedElsewhere[];

const orderResolvers: Record<Exclude<AbilityName, ResolvedElsewhere>, ResolveOrder> = {
  "research-fighter": researchFighter,
  "train-fighter": trainFighter,
  "promote-fighter": promoteFighter,
  "guard-fighter": guardFighter,
  "dope-fighter": dopeFighter,
  "take-a-dive": takeADive,
  "assault-fighter": assaultFighter,
  "poison-fighter": poisonFighter,
  "investigate-manager": investigateManager,
  "prosecute-manager": prosecuteManager,
  "wealth-victory": announceVictoryAttempt,
  "sinister-victory": announceVictoryAttempt,
  "domination-victory": announceVictoryAttempt,
  "give-up": giveUp,
};

function isResolvedElsewhere(abilityName: AbilityName): abilityName is ResolvedElsewhere {
  return resolvedElsewhere.includes(abilityName);
}

// Carries out everything that was waiting for this moment, once each, in the order it was accepted.
// Long jobs go first, so that agents see every crime, and contract offers before the other orders.
export function resolveWaitingOrders(
  gameState: GameState,
  timing: Exclude<AbilityTiming, "immediately">,
): void {
  const waitingOrders = gameState.orders.filter(
    ({ abilityName, isResolved }) =>
      !isResolved && abilityDefinitions[abilityName].timing === timing,
  );

  const offers = waitingOrders.filter(({ abilityName }) => abilityName === "offer-contract");
  answerContractOffers(gameState, offers);
  if (timing === "before-fight") carryOnFollowing(gameState);
  if (timing === "end-of-week") carryOnDrugSales(gameState);
  for (const order of waitingOrders) resolveOrder(gameState, order);
}

export function resolveOrder(gameState: GameState, order: ManagerOrder): void {
  order.isResolved = true;
  const { abilityName } = order;
  if (isResolvedElsewhere(abilityName)) return;

  const { label } = abilityDefinitions[abilityName];
  const manager = findOrderingManager(gameState, order);
  const isPerformerStillHere =
    order.performerId === manager.id || findPerformingEmployee(gameState, order) !== undefined;
  if (!isPerformerStillHere) {
    recordActivity(gameState, manager, {
      kind: "warning",
      topic: abilityName,
      subject: `${label} called off`,
      message: `${label} did not happen, because ${order.performerName} no longer works for you.`,
    });
    return;
  }
  if (findFighter(gameState, order.targetId)?.isDead) {
    recordActivity(gameState, manager, {
      kind: "warning",
      topic: abilityName,
      subject: `${label} called off`,
      message: `${label} did not happen, because ${order.targetName} was found dead.`,
    });
    return;
  }
  orderResolvers[abilityName](gameState, order);
}
