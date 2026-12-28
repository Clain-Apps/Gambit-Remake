import { explainDecisionBlock } from "@/shared-game-rules/explain-order-block";
import type {
  CommandAnswer,
  ManagerCommand,
  ManagerDecision,
} from "@/shared-types/game/manager-command";
import { createPlayerGameView } from "../create-player-game-view";
import { findManager } from "../find-in-game";
import type { GameState, Manager } from "../game-state";
import { acceptOrder } from "./accept-order";
import { acceptPersonalOffer } from "./accept-personal-offer";
import { addEvidence } from "./add-evidence";
import { placeBet, removeBet } from "./bets";
import { borrowMoney, repayLoan } from "./loans";

// Carries out one manager's decision completely, or refuses it and changes nothing.
export function carryOutCommand(
  gameState: GameState,
  managerId: string,
  { requestId, weekNumber, decision }: ManagerCommand,
): CommandAnswer {
  const manager = findManager(gameState, managerId);
  if (manager === undefined) return { isAccepted: false, reason: "You are not in this game." };

  // Reading changes nothing in the game, so it is allowed whenever the phone can be in somebody's hand.
  if (decision.kind === "read-message") {
    const message = manager.activity.find(({ id }) => id === decision.messageId);
    if (message === undefined) return { isAccepted: false, reason: "There is no such message." };
    message.isRead = true;
    return { isAccepted: true };
  }

  // The answer may have been lost on the way, so repeating a command gets the same answer again.
  if (manager.carriedOutRequestIds.has(requestId)) return { isAccepted: true };

  if (weekNumber !== gameState.weekNumber) {
    return {
      isAccepted: false,
      reason: `That was for week ${weekNumber}. It is now week ${gameState.weekNumber}.`,
    };
  }

  const refusal =
    explainDecisionBlock(createPlayerGameView(gameState, managerId))?.reason ??
    carryOutDecision(gameState, manager, decision);
  if (refusal !== null) return { isAccepted: false, reason: refusal };

  manager.carriedOutRequestIds.add(requestId);
  return { isAccepted: true };
}

// Returns why the decision was refused, or null when it was carried out.
function carryOutDecision(
  gameState: GameState,
  manager: Manager,
  decision: Exclude<ManagerDecision, { kind: "read-message" }>,
): string | null {
  switch (decision.kind) {
    case "place-bet":
      return placeBet(gameState, manager, decision);
    case "remove-bet":
      return removeBet(gameState, manager);
    case "give-order":
      return acceptOrder(gameState, manager, decision.order);
    case "add-evidence":
      return addEvidence(gameState, manager, decision);
    case "accept-personal-offer":
      return acceptPersonalOffer(gameState, manager, decision.professionalId);
    case "borrow-money":
      return borrowMoney(gameState, manager, decision.amount);
    case "repay-loan":
      return repayLoan(gameState, manager, decision.amount);
  }
}
