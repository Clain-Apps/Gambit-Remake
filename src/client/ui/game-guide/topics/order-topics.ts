import {
  abilityDefinitions,
  gameEndingRules,
  tournamentFighterCount,
  victoryGoals,
} from "@/shared-game-rules/ability-definitions";
import {
  attackChancePerSkill,
  calculateDrugIncome,
  fighterFactsLearned,
  guardedAttackChance,
  noticeCrimeChances,
  noticeFollowerChance,
  overdoseChances,
  poisonEffectChances,
  unguardedAttackChances,
} from "@/shared-game-rules/ability-outcomes";
import { winningsRules } from "@/shared-game-rules/betting-rules";
import {
  competingDealerCount,
  drugSaleWeeks,
  murderWeeks,
  stakeoutWeeks,
  weeksUntilVictoryIsDecided,
} from "@/shared-game-rules/long-jobs";
import type { AbilityName } from "@/shared-types/game/order";
import { defineTopics, type Topic } from "../topic";

const { byManager, byScout, byAgent } = fighterFactsLearned;
const { sickness, hallucination, death } = poisonEffectChances;
const cash = (amount: number) => `$${amount.toLocaleString("en-US")}`;

function describeAttackChance(unguarded: number): string {
  return `${unguarded}% if unguarded and ${guardedAttackChance}% if guarded, plus ${attackChancePerSkill}% for every point of the attacker's skill and minus ${attackChancePerSkill}% for every point of guard skill.`;
}

function summarise(abilityName: AbilityName): { title: string; summary: string } {
  const { label, summary } = abilityDefinitions[abilityName];
  return { title: label, summary };
}

// One topic for each ability, under the ability's own name, so that its card can open it.
export const orderTopics = defineTopics({
  orders: {
    title: "Orders",
    summary:
      "Everything you or your staff can be told to do. Most cost money and time, and none can be taken back.",
    children: [
      "research-fighter",
      "train-fighter",
      "promote-fighter",
      "guard-fighter",
      "dope-fighter",
      "take-a-dive",
      "assault-fighter",
      "poison-fighter",
      "murder-fighter",
      "do-surveillance",
      "investigate-manager",
      "prosecute-manager",
    ],
  },
  "research-fighter": {
    ...summarise("research-fighter"),
    points: [
      `You learn ${byManager} facts, a Talent Scout ${byScout} plus skill, a Private Agent ${byAgent} plus skill.`,
      "Picked at random from stats, fights, wins and manager. Never one you already learned this week.",
      "Always works and nobody is told. Facts can change after you learn them.",
    ],
    children: ["fighters"],
  },
  "train-fighter": {
    ...summarise("train-fighter"),
    points: [
      "A session adds progress towards a point of strength or fitness. A better Trainer adds more.",
      "Training in the week of the fight gains about as much as it costs.",
      "A gain or an injury makes the news if they fight this week.",
    ],
    children: ["training", "exhausted"],
  },
  "promote-fighter": {
    ...summarise("promote-fighter"),
    points: [
      "A Promoter adds their skill to the fighter's publicity.",
      "The fight pays more whoever wins, so a rival who backs the winner gains too.",
      "Everyone reads about it before the fight.",
    ],
    children: ["publicity"],
  },
  "guard-fighter": {
    ...summarise("guard-fighter"),
    points: [
      `Starts right away and lasts until the week ends. More guards add their skill together.`,
      "You can guard any fighter, also one you only bet on.",
      "Covers assault, poison and murder, but not doping. A blocked attack makes the news.",
    ],
    children: ["assault-fighter"],
  },
  "dope-fighter": {
    ...summarise("dope-fighter"),
    points: [
      `A deadly overdose has a ${overdoseChances.ordinary}% chance, or ${overdoseChances.whenAlreadyDoped}% if already doped this week.`,
      "Works on any fighter in this week's fight, so you can dope whoever you bet on. Guards do not stop it.",
      "Illegal, and it always makes the news, without your name.",
    ],
    children: ["doped", "crimes"],
  },
  "take-a-dive": {
    ...summarise("take-a-dive"),
    points: [
      "They still go at their opponent, but pull their punches, seldom kick and guard late.",
      "They never press an advantage or lose heart. But a rampage makes them forget the plan, and fight properly until it passes.",
      "Once they have lost about 80% of their stamina, the next hit puts them down.",
      `If they lose you miss the ${cash(winningsRules.ownedWinnerAmount)} or more that their win would pay, but you can bet on somebody else.`,
      "Only this week's fight is affected, and it does not make the news.",
    ],
    children: ["prize-money", "betting"],
  },
  "assault-fighter": {
    ...summarise("assault-fighter"),
    points: [
      describeAttackChance(unguardedAttackChances["assault-fighter"]),
      "Happens before the fight. The injury outlasts the week.",
      "Illegal: a watching agent may get evidence, even if it fails. It makes the news without your name.",
    ],
    children: ["injured", "guard-fighter", "crimes"],
  },
  "poison-fighter": {
    ...summarise("poison-fighter"),
    points: [
      describeAttackChance(unguardedAttackChances["poison-fighter"]),
      `If it works: ${sickness}% sick, ${hallucination}% hallucinating, ${death}% dead. Sickness and visions are gone next week.`,
      "Illegal: a watching agent may get evidence, even if it fails. It makes the news without your name.",
    ],
    children: ["sick", "hallucinating", "guard-fighter", "crimes"],
  },
  "murder-fighter": {
    ...summarise("murder-fighter"),
    points: [
      `A Hitman follows them for up to ${murderWeeks} weeks and strikes once, before the fight.`,
      describeAttackChance(unguardedAttackChances["murder-fighter"]),
      "Only guards who are there that week help.",
      `Each week there is a ${noticeFollowerChance}% chance their manager notices somebody following.`,
      "A murdered fighter is gone for good. Murder has the heaviest sentence.",
    ],
    children: ["long-jobs", "guard-fighter", "crimes"],
  },
  "do-surveillance": {
    ...summarise("do-surveillance"),
    points: [
      `Each crime is caught with ${noticeCrimeChances.base}% plus ${noticeCrimeChances.perSkill}% per skill, over ${stakeoutWeeks} weeks.`,
      "Watch a rival for the crimes they order, or a fighter for crimes against them. Your own do not count.",
      "Doping, assault, poison, murder and selling drugs are crimes, even when they fail.",
      `A rival never notices. A fighter's manager has a ${noticeFollowerChance}% chance each week to hear of a follower.`,
    ],
    children: ["evidence", "crimes", "long-jobs"],
  },
  "investigate-manager": {
    ...summarise("investigate-manager"),
    points: [
      "Learns one fact per point of the agent's skill: money, debt, employees, fighters, evidence or recent activity.",
      "Always works and the rival is not told. Facts can change afterwards.",
      "Their evidence shows what they could sue you for. Their staff show how close they are to winning.",
    ],
  },
  "prosecute-manager": {
    ...summarise("prosecute-manager"),
    points: [
      "Uses up your evidence, win or lose.",
      "Your lawyer works on it until the trial and does nothing else.",
      "Everyone reads about it, with your name. The accused has time to hire lawyers.",
      "One lawsuit at a time against the same rival.",
    ],
    children: ["lawsuits", "evidence", "jail"],
  },
  "sell-drugs": {
    ...summarise("sell-drugs"),
    points: [
      `Comes back as ${cash(calculateDrugIncome(1))}, ${cash(calculateDrugIncome(2))} or ${cash(calculateDrugIncome(3))} for a dealer of skill 1, 2 or 3.`,
      `Takes ${drugSaleWeeks - 1} weeks, or ${drugSaleWeeks} if ${competingDealerCount} or more dealers are selling.`,
      "Illegal: an agent watching you may get evidence in every week the dealer is away.",
      "If you go to jail in the meantime, the dealer and the money are gone.",
    ],
    children: ["crimes", "long-jobs"],
  },
  "offer-contract": {
    ...summarise("offer-contract"),
    points: [
      "Private: nobody sees what a rival offered. Offers open at the end of the week.",
      "If hired, the first pay is due at that week's end, and they start the next.",
    ],
    children: ["contracts", "wages"],
  },
  "wealth-victory": {
    ...summarise("wealth-victory"),
    points: [
      victoryGoals["wealth-victory"],
      gameEndingRules["wealth-victory"].effect,
      gameEndingRules["wealth-victory"].risk,
    ],
    children: ["stopping-a-victory", "lawyer"],
  },
  "sinister-victory": {
    ...summarise("sinister-victory"),
    points: [
      victoryGoals["sinister-victory"],
      gameEndingRules["sinister-victory"].effect,
      gameEndingRules["sinister-victory"].risk,
    ],
    children: ["stopping-a-victory", "hitman", "thug"],
  },
  "domination-victory": {
    ...summarise("domination-victory"),
    points: [
      victoryGoals["domination-victory"],
      `The ${tournamentFighterCount} contracted fighters with the best win rates meet in a knockout tournament, whoever manages them.`,
      "The champion's manager wins, so the more of them are yours the better.",
      gameEndingRules["domination-victory"].risk,
      `Everybody hears about an attempt. It is decided ${weeksUntilVictoryIsDecided} weeks later.`,
    ],
    children: ["stopping-a-victory", "fighting"],
  },
  "give-up": {
    ...summarise("give-up"),
    points: [gameEndingRules["give-up"].effect, gameEndingRules["give-up"].risk],
  },
}) satisfies Record<AbilityName, Topic> & Record<"orders", Topic>;
