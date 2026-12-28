import {
  betSizePercentages,
  calculateFighterMultiplier,
  winningsRules,
} from "@/shared-game-rules/betting-rules";
import {
  battleRoyaleRules,
  weeksOfRestAfterFight,
  weeksScheduledAhead,
} from "@/shared-game-rules/fight-sizes";
import { loanRules } from "@/shared-game-rules/loan-rules";
import {
  countBookingTickets,
  fightBonusRules,
  maximumPublicity,
  weeksPerPointLost,
} from "@/shared-game-rules/publicity-rules";
import { defineTopics } from "../topic";

const royaleMultiplier = Number(
  calculateFighterMultiplier(battleRoyaleRules.fighterCount).toFixed(1),
);

export const moneyTopics = defineTopics({
  money: {
    title: "Money",
    summary:
      "Money comes from bets, from your fighter winning, and from drugs. It goes on wages, orders and debts.",
    children: ["betting", "prize-money", "publicity", "wages", "loans", "sell-drugs"],
  },
  betting: {
    title: "Betting",
    summary: "One bet on this week's fight. Your stake is taken when the fight ends.",
    points: [
      `Small, medium and large are ${betSizePercentages.small}%, ${betSizePercentages.medium}% and ${betSizePercentages.large}% of your money.`,
      `A win pays $${winningsRules.baseAmount} plus ${winningsRules.stakeMultiplier} times your stake, multiplied for the number of fighters.`,
      `That is ${calculateFighterMultiplier(2)} with two, ${calculateFighterMultiplier(3)} with three, ${calculateFighterMultiplier(4)} with four, and ${royaleMultiplier} in a battle royale of ${battleRoyaleRules.fighterCount}.`,
      "On fight day rivals see who you backed and the size, but never the amount.",
    ],
    children: ["prize-money", "publicity"],
  },
  "prize-money": {
    title: "Managing the Winner",
    summary: "Your own fighter always pays you more than anybody else's.",
    points: [
      `$${winningsRules.ownedWinnerAmount} when they win, without a bet.`,
      `Your own bet on them pays ${winningsRules.ownFighterMultiplier} times as much.`,
      `You take ${winningsRules.managersCutPercentage}% of whatever rivals win on your fighter.`,
    ],
    children: ["publicity"],
  },
  publicity: {
    title: "Publicity",
    summary:
      "How famous a fighter is. Everyone sees it. It does nothing in the ring, but brings fights and money.",
    points: [
      `Each point of every fighter makes the whole fight pay ${fightBonusRules.percentagePerPublicity}% more, whoever wins, up to ${fightBonusRules.maximumPercentage}%.`,
      `With 1 point they are ${countBookingTickets(1)} times as likely to be drawn for a fight, with ${maximumPublicity} ${countBookingTickets(maximumPublicity)} times.`,
      `Fights are drawn ${weeksScheduledAhead} weeks ahead, and whoever fights sits out the next ${weeksOfRestAfterFight}.`,
      `A Promoter raises it, up to ${maximumPublicity}. A lost fight costs 1, and so do ${weeksPerPointLost} weeks without a promotion or a fight.`,
    ],
    children: ["promote-fighter", "schedule"],
  },
  wages: {
    title: "Wages",
    summary:
      "Everybody under contract is paid at the end of every week, from the week you hire them.",
    points: ["Somebody whose contract has run out leaves before wages are paid."],
    children: ["contracts"],
  },
  loans: {
    title: "The Loan Shark",
    summary: "Money now, with interest every week, and violence if you do not pay.",
    points: [
      `You can owe up to $${loanRules.maximumDebt}, with ${loanRules.weeklyInterestPercentage}% added at the end of each week, the first too.`,
      `No payment in the first week. After that, at least $${loanRules.minimumWeeklyPayment} a week.`,
      `Miss ${loanRules.missedWeeksUntilViolence} weeks in a row and a fighter loses ${loanRules.statLostToViolence} points of strength, fitness or intelligence for good, every week you keep him waiting.`,
      "Borrowing more counts against what you have paid him this week.",
    ],
  },
});
