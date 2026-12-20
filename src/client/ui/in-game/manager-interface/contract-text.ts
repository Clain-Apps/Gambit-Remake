import type { Contract, RequestedContract } from "@/shared-types/game/contract";

export function describeContract({ weeklyPay, weeksRemaining }: Contract): string {
  const timeLeft =
    weeksRemaining === 0
      ? "this is their final week"
      : `${countWeeks(weeksRemaining)} left after this one`;
  return `$${weeklyPay} a week, ${timeLeft}`;
}

export function describeRequest({ weeklyPay, numberOfWeeks }: RequestedContract): string {
  return `asks for $${weeklyPay} a week for ${countWeeks(numberOfWeeks)}`;
}

export function countWeeks(numberOfWeeks: number): string {
  return numberOfWeeks === 1 ? "1 week" : `${numberOfWeeks} weeks`;
}
