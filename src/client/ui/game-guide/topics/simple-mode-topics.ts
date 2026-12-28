import {
  abilityDefinitions,
  tournamentFighterCount,
  victoryGoals,
} from "@/shared-game-rules/ability-definitions";
import {
  attackChancePerSkill,
  fighterFactsLearned,
  guardedAttackChance,
  unguardedAttackChances,
} from "@/shared-game-rules/ability-outcomes";
import { weeksUntilVictoryIsDecided } from "@/shared-game-rules/long-jobs";
import type { Topic } from "../topic";
import type { TopicId } from "./all-topics";

const { availableFromWeek } = abilityDefinitions["domination-victory"];

// How the guide differs in Simple mode: null leaves a topic out, and anything else replaces those
// parts of it. A topic that is left out also goes from every list of links.
export const simpleModeTopics: Partial<Record<TopicId, Partial<Topic> | null>> = {
  "talent-scout": null,
  trainer: null,
  promoter: null,
  "drug-dealer": null,
  "private-agent": null,
  hitman: null,
  lawyer: null,
  "long-jobs": null,
  "promote-fighter": null,
  "dope-fighter": null,
  "take-a-dive": null,
  "poison-fighter": null,
  "murder-fighter": null,
  "do-surveillance": null,
  "investigate-manager": null,
  "prosecute-manager": null,
  "sell-drugs": null,
  "wealth-victory": null,
  "sinister-victory": null,
  court: null,
  crimes: null,
  evidence: null,
  lawsuits: null,
  jail: null,
  loans: null,
  publicity: null,
  doped: null,
  sick: null,
  hallucinating: null,

  "a-week": {
    points: [
      "Your options: bet, hire and give orders until everybody is ready or the time is up.",
      "The news tells everybody what happened, and then the fight starts.",
      "Afterwards bets are paid and wages fall due.",
    ],
  },
  "order-timing": {
    points: [
      "Right away: research and guards.",
      "Before the fight: training and assaults.",
      "At the end of the week: contract offers.",
    ],
  },
  schedule: { summary: "Who fights in the coming weeks, and when a victory attempt is decided." },
  money: {
    summary: "Money comes from bets and from your fighter winning. It goes on wages and orders.",
  },
  staff: {
    summary:
      "You can hire one kind of help, a Thug, with a skill from 1 to 3. Everything else you do yourself.",
  },
  thug: {
    summary: "Guards a fighter against attacks, or injures a rival's fighter before the fight.",
  },
  "research-fighter": {
    points: [
      `You learn ${fighterFactsLearned.byManager} facts.`,
      "Picked at random from stats, fights, wins and manager. Never one you already learned this week.",
      "Always works and nobody is told. Facts can change after you learn them.",
    ],
  },
  "train-fighter": {
    points: [
      "A session adds progress towards a point of strength or fitness.",
      "Training in the week of the fight gains about as much as it costs.",
      "A gain or an injury makes the news if they fight this week.",
    ],
  },
  "guard-fighter": {
    points: [
      "Starts right away and lasts until the week ends. More guards add their skill together.",
      "You can guard any fighter, also one you only bet on.",
      "Stops assaults. A blocked attack makes the news.",
    ],
  },
  "assault-fighter": {
    points: [
      `${unguardedAttackChances["assault-fighter"]}% if unguarded and ${guardedAttackChance}% if guarded, plus ${attackChancePerSkill}% for every point of the attacker's skill and minus ${attackChancePerSkill}% for every point of guard skill.`,
      "Happens before the fight. The injury outlasts the week.",
      "It makes the news without your name.",
    ],
  },
  winning: {
    summary: `A Domination Victory, open from week ${availableFromWeek}. Each attempt is announced to everybody.`,
  },
  "domination-victory": {
    points: [
      victoryGoals["domination-victory"],
      `The ${tournamentFighterCount} contracted fighters with the best win rates meet in a knockout tournament, whoever manages them.`,
      "The champion's manager wins, so the more of them are yours the better.",
      "You pay, but a rival's fighter can win the game for them. Injured fighters enter as they are.",
      `Everybody hears about an attempt. It is decided ${weeksUntilVictoryIsDecided} weeks later.`,
    ],
  },
  "stopping-a-victory": {
    summary: `An attempt is decided ${weeksUntilVictoryIsDecided} weeks after it is announced, before the fight, with what everybody has then.`,
    points: ["Until then, sign and train fighters for the tournament, or injure those of others."],
    children: ["thug"],
  },
};
