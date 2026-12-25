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
  stakeMultiplier: 1.2,
  increasePerFighter: 0.2,
  battleRoyaleMultiplier: 2,
  // For managing the winner, with or without a bet. It means most to a poor manager.
  ownedWinnerAmount: 400,
  // A manager's own bet on their own fighter pays this many times as much.
  ownFighterMultiplier: 1.25,
  // And they take this much of what rivals win on their fighter, in percent. Whoever built a fighter
  // up should earn more than whoever only bets on them.
  managersCutPercentage: 20,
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

function addFightBonus(amount: number, fightBonus: number): number {
  return (amount * (100 + fightBonus)) / 100;
}

// What a winning bet pays, before a rival manager takes their cut. The fight bonus is in percent.
export function calculateBetWinnings({
  stake,
  numberOfFighters,
  fightBonus,
  isOwnFighter,
}: {
  stake: number;
  numberOfFighters: number;
  fightBonus: number;
  isOwnFighter: boolean;
}): number {
  const { baseAmount, stakeMultiplier, ownFighterMultiplier } = winningsRules;
  const amount =
    (baseAmount + stakeMultiplier * stake) *
    calculateFighterMultiplier(numberOfFighters) *
    (isOwnFighter ? ownFighterMultiplier : 1);
  return Math.round(addFightBonus(amount, fightBonus));
}

// What the manager of the winner takes from a rival's winning bet.
export function calculateManagersCut(winnings: number): number {
  return Math.round((winnings * winningsRules.managersCutPercentage) / 100);
}

// Paid to the manager of the winning fighter, whether or not they bet.
export function calculateManagersPrize(fightBonus: number): number {
  return Math.round(addFightBonus(winningsRules.ownedWinnerAmount, fightBonus));
}
