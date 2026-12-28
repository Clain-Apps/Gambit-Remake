import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { personalOfferChances, weeksUntilTrial } from "@/shared-game-rules/ability-outcomes";
import { drugSaleWeeks, murderWeeks, stakeoutWeeks } from "@/shared-game-rules/long-jobs";
import type { Profession } from "@/shared-types/game/employee";
import { defineTopics } from "../topic";

const {
  "murder-fighter": murder,
  "poison-fighter": poisoning,
  "prosecute-manager": lawsuit,
  "do-surveillance": surveillance,
  "sell-drugs": drugSale,
  "sinister-victory": sinisterVictory,
  "wealth-victory": wealthVictory,
} = abilityDefinitions;

export const staffTopics = defineTopics({
  staff: {
    title: "Your Staff",
    summary:
      "Employees do what you cannot, and save your own time. Each profession has its own orders, and a skill from 1 to 3.",
    children: [
      "talent-scout",
      "trainer",
      "promoter",
      "thug",
      "drug-dealer",
      "private-agent",
      "hitman",
      "lawyer",
      "contracts",
      "long-jobs",
    ],
  },
  "talent-scout": {
    title: "Talent Scout",
    summary:
      "Finds out the hidden stats of fighters, and makes contract offers for you, which saves your own action points.",
    children: ["research-fighter", "offer-contract"],
  },
  trainer: {
    title: "Trainer",
    summary:
      "Makes your fighters stronger or fitter for good. A skilled trainer gets there in fewer sessions.",
    children: ["train-fighter"],
  },
  promoter: {
    title: "Promoter",
    summary: "Makes your fighters famous, so they are booked more often and their fights pay more.",
    children: ["promote-fighter", "publicity"],
  },
  thug: {
    title: "Thug",
    summary:
      "Guards a fighter against attacks, or injures a rival's fighter before the fight. Assault is a crime.",
    children: ["guard-fighter", "assault-fighter"],
  },
  "drug-dealer": {
    title: "Drug Dealer",
    summary:
      "Takes your money away to sell drugs, and comes back with a profit. Also lets you dope fighters. Both are crimes.",
    points: [
      `Hire one when you can do without $${drugSale.moneyCost} for ${drugSaleWeeks - 1} or ${drugSaleWeeks} weeks, or want to dope your fighters.`,
      "A rival's Private Agent can catch them in every week that they are away.",
    ],
    children: ["sell-drugs", "dope-fighter", "poison-fighter"],
  },
  "private-agent": {
    title: "Private Agent",
    summary:
      "Spies on rivals and fighters. Uncovers secrets, and catches crimes as evidence for a lawsuit.",
    points: [
      `Hire one when you can spare $${surveillance.moneyCost} for ${stakeoutWeeks} weeks of surveillance, or your rivals commit crimes.`,
      "Evidence is worth nothing until a Lawyer takes it to court.",
    ],
    children: ["do-surveillance", "investigate-manager", "research-fighter", "poison-fighter"],
  },
  hitman: {
    title: "Hitman",
    summary:
      "Follows and murders fighters, or poisons them, which are crimes. Counts double in your gang for a Sinister Victory.",
    points: [
      `Best late in the game: $${murder.moneyCost} for a murder, $${poisoning.moneyCost} for a poisoning with a ${poisoning.requiredProfession} on staff.`,
      `Or to try, or stop, a Sinister Victory ($${sinisterVictory.moneyCost}, from week ${sinisterVictory.availableFromWeek}).`,
      "Early on, a Thug is a far cheaper way to stop a fighter.",
    ],
    children: ["murder-fighter", "poison-fighter", "sinister-victory"],
  },
  lawyer: {
    title: "Lawyer",
    summary:
      "Sues rivals with your evidence, defends you in court, and helps you win a Wealth Victory.",
    points: [
      `Best late in the game: when you have evidence and $${lawsuit.moneyCost} to sue.`,
      `When a rival sues you: the trial is ${weeksUntilTrial} weeks later, and only your lawyers that week defend you.`,
      `For a Wealth Victory ($${wealthVictory.moneyCost}, from week ${wealthVictory.availableFromWeek}), or to stop a rival's.`,
      "Without any of these, a Lawyer has nothing to do and still has to be paid.",
    ],
    children: ["prosecute-manager", "lawsuits", "wealth-victory"],
  },
  contracts: {
    title: "Contracts",
    summary: "You make a weekly offer to somebody looking for work. The length is theirs to set.",
    points: [
      "Everybody secretly has a minimum: 50% to 100% of what they ask.",
      "All offers open at the end of the week. The highest one that is enough wins.",
      "You can offer your own fighter a new contract in its last week.",
      `An employee can only stay if they ask to: ${personalOfferChances.toStay}% do in their final week. The phone tells you.`,
      "Somebody who used to work for you may come back, and offer themselves to you alone.",
    ],
    children: ["offer-contract", "wages"],
  },
  "long-jobs": {
    title: "Long Jobs",
    summary: "Some work takes weeks, and whoever is on it does nothing else.",
    points: [
      `Surveillance takes ${stakeoutWeeks} weeks, a murder up to ${murderWeeks}, selling drugs ${drugSaleWeeks - 1} or ${drugSaleWeeks}, and a trial is ${weeksUntilTrial} weeks after the lawsuit.`,
      "If their contract ends too soon they stay for the job, and the price goes up by their wages.",
    ],
    children: ["do-surveillance", "murder-fighter", "sell-drugs", "lawsuits"],
  },
});

// Which topic tells a player about each profession.
export const professionTopicIds = {
  "Talent Scout": "talent-scout",
  Trainer: "trainer",
  Promoter: "promoter",
  Thug: "thug",
  "Drug Dealer": "drug-dealer",
  "Private Agent": "private-agent",
  Hitman: "hitman",
  Lawyer: "lawyer",
} as const satisfies Record<Profession, keyof typeof staffTopics>;
