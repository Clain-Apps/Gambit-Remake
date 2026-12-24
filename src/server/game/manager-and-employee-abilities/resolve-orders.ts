import { abilityDefinitions, type AbilityTiming } from "@/shared-game-rules/ability-definitions";
import type { AbilityName } from "@/shared-types/game/order";
import { findFighter } from "../find-in-game";
import type { GameState, ManagerOrder } from "../game-state";
import { recordActivity } from "../record-activity";
import { assaultFighter } from "./assault-fighter";
import { attemptSinisterVictory, attemptWealthVictory } from "./attempt-victory";
import { bookFinalTournament } from "./book-final-tournament";
import { doSurveillance } from "./do-surveillance";
import { dopeFighter } from "./dope-fighter";
import { giveUp } from "./give-up";
import { guardFighter } from "./guard-fighter";
import { investigateManager } from "./investigate-manager";
import { murderFighter } from "./murder-fighter";
import { answerContractOffers } from "./offer-contract";
import { findOrderingManager, findPerformingEmployee } from "./order-participants";
import { poisonFighter } from "./poison-fighter";
import { promoteFighter } from "./promote-fighter";
import { prosecuteManager } from "./prosecute-manager";
import { researchFighter } from "./research-fighter";
import { sellDrugs } from "./sell-drugs";
import { takeADive } from "./take-a-dive";
import { trainFighter } from "./train-fighter";

// Does one accepted order. The rules were checked when the order was accepted.
type ResolveOrder = (gameState: GameState, order: ManagerOrder) => void;

// Contract offers are missing because competing offers are answered together.
const orderResolvers: Record<Exclude<AbilityName, "offer-contract">, ResolveOrder> = {
  "research-fighter": researchFighter,
  "train-fighter": trainFighter,
  "promote-fighter": promoteFighter,
  "guard-fighter": guardFighter,
  "dope-fighter": dopeFighter,
  "take-a-dive": takeADive,
  "assault-fighter": assaultFighter,
  "poison-fighter": poisonFighter,
  "murder-fighter": murderFighter,
  "do-surveillance": doSurveillance,
  "investigate-manager": investigateManager,
  "prosecute-manager": prosecuteManager,
  "sell-drugs": sellDrugs,
  "wealth-victory": attemptWealthVictory,
  "sinister-victory": attemptSinisterVictory,
  "domination-victory": bookFinalTournament,
  "give-up": giveUp,
};

// Carries out everything that was waiting for this moment, once each, in the order it was accepted.
// Surveillance goes before the crimes it might see, and contract offers before anything else.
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
  for (const offer of offers) offer.isResolved = true;

  const surveillance = waitingOrders.filter(({ abilityName }) => abilityName === "do-surveillance");
  const otherOrders = waitingOrders.filter(
    (order) => !offers.includes(order) && !surveillance.includes(order),
  );
  for (const order of [...surveillance, ...otherOrders]) {
    resolveOrder(gameState, order);
    // The game is won, so nothing after this matters.
    if (gameState.victoryAttempts.some(({ isSuccessful }) => isSuccessful)) return;
  }
}

export function resolveOrder(gameState: GameState, order: ManagerOrder): void {
  order.isResolved = true;
  const { abilityName } = order;
  if (abilityName === "offer-contract") return;

  const { label } = abilityDefinitions[abilityName];
  const manager = findOrderingManager(gameState, order);
  const isPerformerStillHere =
    order.performerId === manager.id || findPerformingEmployee(gameState, order) !== undefined;
  if (!isPerformerStillHere) {
    recordActivity(gameState, manager, {
      kind: "warning",
      subject: `${label} called off`,
      message: `${label} did not happen, because ${order.performerName} no longer works for you.`,
    });
    return;
  }
  if (findFighter(gameState, order.targetId)?.isDead) {
    recordActivity(gameState, manager, {
      kind: "warning",
      subject: `${label} called off`,
      message: `${label} did not happen, because ${order.targetName} was found dead.`,
    });
    return;
  }
  orderResolvers[abilityName](gameState, order);
}
