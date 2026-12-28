import { explainPersonalOfferBlock } from "@/shared-game-rules/explain-order-block";
import { createPlayerGameView } from "../create-player-game-view";
import type { GameState, Manager } from "../game-state";
import { identifyProfessional } from "../identify-people";
import { recordActivity, referToProfessional } from "../record-activity";

// They came to the manager themselves, so it takes no time and there is nothing to negotiate.
export function acceptPersonalOffer(
  gameState: GameState,
  manager: Manager,
  professionalId: string,
): string | null {
  const block = explainPersonalOfferBlock(
    createPlayerGameView(gameState, manager.id),
    professionalId,
  );
  if (block !== null) return block.reason;
  const offer = manager.personalOffers.find(({ id }) => id === professionalId);
  if (offer === undefined) return "They are no longer offering this.";

  const { name, requestedContract, isStaying } = offer;
  const { weeklyPay, numberOfWeeks } = requestedContract;
  // The end of this week takes one week off every contract, which makes next week the first.
  const contract = { weeklyPay, weeksRemaining: numberOfWeeks };
  const employee = manager.employees.find(({ id }) => id === professionalId);
  if (employee !== undefined) {
    employee.contract = contract;
  } else {
    manager.employees.push({
      ...identifyProfessional(offer),
      contract,
      // They start next week.
      actionPoints: 0,
      job: null,
    });
  }
  manager.personalOffers = manager.personalOffers.filter((other) => other !== offer);
  recordActivity(gameState, manager, {
    kind: "result",
    topic: "offer-contract",
    subject: `${name} ${isStaying ? "stays" : "signed"}`,
    message: `${name} ${isStaying ? "stays with you" : "works for you again from next week"}: $${weeklyPay} a week for ${numberOfWeeks} weeks.`,
    people: [referToProfessional(offer)],
  });
  return null;
}
