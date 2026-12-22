import type { Contract, RequestedContract } from "@/shared-types/game/contract";
import type { Order } from "@/shared-types/game/order";

export function describeContract({ weeklyPay, weeksRemaining }: Contract): string {
  const timeLeft =
    weeksRemaining === 0
      ? "this is their final week"
      : `${countWeeks(weeksRemaining)} left after this one`;
  return `$${weeklyPay} a week, ${timeLeft}`;
}

// The short form, for a card.
export function describeTimeLeft({ weeksRemaining }: Contract): string {
  return weeksRemaining === 0 ? "final week" : `${countWeeks(weeksRemaining)} left`;
}

export function describeTerms({ weeklyPay, numberOfWeeks }: RequestedContract): string {
  return `$${weeklyPay}/wk · ${countWeeks(numberOfWeeks)}`;
}

// The offer you made somebody this week, while they have not answered it.
export function describeOffer(orders: Order[], candidateId: string): string | undefined {
  const offer = orders.find(
    ({ abilityName, targetId, isResolved }) =>
      abilityName === "offer-contract" && targetId === candidateId && !isResolved,
  );
  return offer && `$${offer.weeklyPay}/wk`;
}

export function countWeeks(numberOfWeeks: number): string {
  return numberOfWeeks === 1 ? "1 week" : `${numberOfWeeks} weeks`;
}
