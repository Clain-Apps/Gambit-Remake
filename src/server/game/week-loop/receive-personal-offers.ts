import { personalOfferChances } from "@/shared-game-rules/ability-outcomes";
import type { PersonalOffer, Professional } from "@/shared-types/game/employee";
import { happensWithPercentage } from "../chance";
import type { GameState, Manager } from "../game-state";
import { identifyProfessional } from "../identify-people";
import { recordActivity, referToProfessional } from "../record-activity";
import { shuffle } from "../shuffle";
import { decideProfessionalTerms } from "./find-job-seekers";

// Some employees would like to stay when their contract ends, and now and then somebody who used to
// work for a manager comes back to them instead of advertising. Nobody else hears about either.
export function receivePersonalOffers(gameState: GameState): void {
  for (const manager of gameState.managers) sendVisitorsAway(gameState, manager);
  for (const manager of shuffle(gameState.managers)) {
    if (manager.hasGivenUp) continue;
    manager.personalOffers = [
      ...manager.employees.filter(wantsToStay).map((employee) => makeOffer(employee, true)),
      ...inviteFormerEmployee(gameState, manager).map((visitor) => makeOffer(visitor, false)),
    ];
    for (const offer of manager.personalOffers) announceOffer(gameState, manager, offer);
  }
}

// Whoever came last week and was not hired can look for work elsewhere.
export function sendVisitorsAway(gameState: GameState, manager: Manager): void {
  const visitors = manager.personalOffers.filter(({ isStaying }) => !isStaying);
  gameState.professionals.push(...visitors.map(identifyProfessional));
  manager.personalOffers = [];
}

function wantsToStay({ contract }: Manager["employees"][number]): boolean {
  return contract.weeksRemaining === 0 && happensWithPercentage(personalOfferChances.toStay);
}

// At most one a week. They leave the others, so that nobody else can hire them this week.
function inviteFormerEmployee(gameState: GameState, manager: Manager): Professional[] {
  const visitor = shuffle(gameState.professionals).find(
    ({ id }) =>
      manager.formerEmployeeIds.has(id) && happensWithPercentage(personalOfferChances.toReturn),
  );
  if (visitor === undefined) return [];
  gameState.professionals = gameState.professionals.filter((other) => other !== visitor);
  return [visitor];
}

function makeOffer(professional: Professional, isStaying: boolean): PersonalOffer {
  return {
    ...identifyProfessional(professional),
    requestedContract: decideProfessionalTerms(professional),
    isStaying,
  };
}

function announceOffer(gameState: GameState, manager: Manager, offer: PersonalOffer): void {
  const { name, profession, requestedContract, isStaying } = offer;
  const { weeklyPay, numberOfWeeks } = requestedContract;
  recordActivity(gameState, manager, {
    kind: "result",
    topic: "offer-contract",
    subject: isStaying ? `${name} wants to stay` : `${name} is back`,
    alert: "personal-offer",
    message: `${isStaying ? `${profession} ${name}'s contract ends this week, but they would like to stay` : `${profession} ${name} used to work for you, and came to your office to ask for a job`}: $${weeklyPay} a week for ${numberOfWeeks} weeks. The offer is only for you, and only for this week.`,
    people: [referToProfessional(offer)],
  });
}
