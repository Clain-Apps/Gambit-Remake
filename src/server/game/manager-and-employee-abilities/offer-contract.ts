import { isOfferTooLow, lowestAcceptableShares } from "@/shared-game-rules/ability-outcomes";
import type { PersonReference } from "@/shared-types/game/activity";
import { pickByWeight, pickOne } from "../chance";
import { findFighter } from "../find-in-game";
import type { GameState, ManagerOrder } from "../game-state";
import { identifyProfessional } from "../identify-people";
import { recordActivity } from "../record-activity";
import { findOrderingManager } from "./order-participants";

// Every offer for one candidate is answered together. Offers below what the candidate will accept are
// refused, then the highest pay wins, then chance decides a tie.
export function answerContractOffers(gameState: GameState, offers: ManagerOrder[]): void {
  const candidateIds = new Set(offers.map(({ targetId }) => targetId));
  for (const candidateId of candidateIds) {
    answerOffersToCandidate(
      gameState,
      offers.filter(({ targetId }) => targetId === candidateId),
    );
  }
}

function answerOffersToCandidate(gameState: GameState, offers: ManagerOrder[]): void {
  const candidateId = offers[0].targetId;
  const fighter = findFighter(gameState, candidateId);
  const jobSeeker = gameState.jobSeekers.find(({ id }) => id === candidateId);
  const requestedContract = jobSeeker?.requestedContract ?? fighter?.requestedContract;

  function report(order: ManagerOrder, outcome: string, answer: string): void {
    const person: PersonReference = {
      kind: fighter === undefined ? "professional" : "fighter",
      id: String(candidateId),
      name: String(order.targetName),
      portrait: (fighter ?? jobSeeker)?.portrait ?? null,
    };
    recordActivity(gameState, findOrderingManager(gameState, order), {
      kind: "result",
      topic: "offer-contract",
      subject: `${order.targetName} ${outcome}`,
      message: `${order.targetName} ${answer}`,
      people: [person],
    });
  }

  if (fighter?.isDead || !requestedContract) {
    for (const order of offers) report(order, "unavailable", "can no longer accept your offer.");
    return;
  }

  const acceptableOffers: ManagerOrder[] = [];
  for (const order of offers) {
    // Decided separately for each offer.
    const { share } = pickByWeight(lowestAcceptableShares, ({ percentage }) => percentage);
    if (isOfferTooLow(readWeeklyPay(order), requestedContract.weeklyPay, share)) {
      report(
        order,
        "declined",
        `declined your offer of $${readWeeklyPay(order)} a week as too low.`,
      );
    } else {
      acceptableOffers.push(order);
    }
  }

  const highestPay = Math.max(...acceptableOffers.map(readWeeklyPay));
  const acceptedOffer = pickOne(
    acceptableOffers.filter((order) => readWeeklyPay(order) === highestPay),
  );
  if (acceptedOffer === undefined) return;

  signContract(gameState, acceptedOffer, requestedContract.numberOfWeeks);
  report(
    acceptedOffer,
    "signed",
    `accepted your offer: $${highestPay} a week for ${requestedContract.numberOfWeeks} weeks.`,
  );
  for (const order of acceptableOffers) {
    if (order !== acceptedOffer) {
      report(
        order,
        "declined",
        `turned down your offer of $${readWeeklyPay(order)} for another manager's.`,
      );
    }
  }
}

function signContract(gameState: GameState, offer: ManagerOrder, numberOfWeeks: number): void {
  // The end of this week takes one week off every contract, which makes next week the first.
  const contract = { weeklyPay: readWeeklyPay(offer), weeksRemaining: numberOfWeeks };
  const jobSeeker = gameState.jobSeekers.find(({ id }) => id === offer.targetId);
  gameState.jobSeekers = gameState.jobSeekers.filter((other) => other !== jobSeeker);

  if (jobSeeker?.kind === "professional") {
    findOrderingManager(gameState, offer).employees.push({
      ...identifyProfessional(jobSeeker),
      contract,
      actionPoints: 1,
      job: null,
    });
    return;
  }
  const fighter = findFighter(gameState, offer.targetId);
  if (fighter === undefined) return;
  fighter.managerId = offer.managerId;
  fighter.contract = contract;
  fighter.requestedContract = null;
}

function readWeeklyPay({ weeklyPay }: ManagerOrder): number {
  return weeklyPay ?? 0;
}
