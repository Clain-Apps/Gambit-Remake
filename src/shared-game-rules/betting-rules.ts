import type { BetSize } from "@/shared-types/game/manager-command";
import { isBattleRoyale } from "./fight-sizes";

export const betSizes: BetSize[] = ["small", "medium", "large"];

export const betSizeLabels: Record<BetSize, string> = {
  small: "Small",
  medium: "Medium",
  large: "Large",
};

export const betSizePercentages: Record<BetSize, number> = {
  small: 10,
  medium: 30,
  large: 50,
};

export const winningsRules = {
  baseAmount: 350,
  amountPerPublicity: 10,
  stakeMultiplier: 1.2,
  increasePerFighter: 0.2,
  ownedWinnerAmount: 400,
  battleRoyaleMultiplier: 2,
};

// The stake is taken when the fight ends, from the money the manager has then. Before that it is an
// estimate.
export function calculateStake(money: number, size: BetSize): number {
  return Math.max(0, Math.round((money * betSizePercentages[size]) / 100));
}

export function calculateFighterMultiplier(numberOfFighters: number): number {
  const { increasePerFighter, battleRoyaleMultiplier } = winningsRules;
  const multiplier = 1 + increasePerFighter * numberOfFighters;
  return isBattleRoyale(numberOfFighters) ? multiplier * battleRoyaleMultiplier : multiplier;
}

export function calculateBetWinnings(
  stake: number,
  numberOfFighters: number,
  totalPublicity: number,
): number {
  const { baseAmount, amountPerPublicity, stakeMultiplier } = winningsRules;
  return Math.round(
    (baseAmount + amountPerPublicity * totalPublicity + stakeMultiplier * stake) *
      calculateFighterMultiplier(numberOfFighters),
  );
}

// Paid to the manager of the winning fighter, whether or not they bet.
export function calculateOwnerWinnings(winnerPublicity: number): number {
  const { ownedWinnerAmount } = winningsRules;
  return ownedWinnerAmount + (ownedWinnerAmount * winnerPublicity) / 2;
}
