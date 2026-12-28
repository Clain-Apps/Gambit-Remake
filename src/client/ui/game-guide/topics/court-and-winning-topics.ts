import { guiltChances, weeksUntilTrial } from "@/shared-game-rules/ability-outcomes";
import { weeksUntilVictoryIsDecided } from "@/shared-game-rules/long-jobs";
import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { defineTopics } from "../topic";

const { availableFromWeek } = abilityDefinitions["wealth-victory"];

export const courtAndWinningTopics = defineTopics({
  court: {
    title: "Crime and Court",
    summary: "Crimes leave evidence. Evidence in court can fine a rival or put them in jail.",
    children: ["crimes", "evidence", "lawsuits", "jail"],
  },
  crimes: {
    title: "Crimes",
    summary:
      "Doping, assault, poison, murder and selling drugs are against the law, even when they fail.",
    points: ["Only somebody who is watching can catch you."],
    children: ["do-surveillance"],
  },
  evidence: {
    title: "Evidence",
    summary:
      "Proof your agents collected, good enough for court. The accused does not know you have it.",
    points: [
      "Caught crimes go into your evidence folder.",
      "Evidence can be added to a lawsuit, free, until the trial.",
    ],
    children: ["do-surveillance", "lawsuits"],
  },
  lawsuits: {
    title: "Lawsuits",
    summary: `A rival is tried ${weeksUntilTrial} weeks after you sue.`,
    points: [
      `Each piece of evidence is judged on its own: ${guiltChances.base}%, plus or minus ${guiltChances.perLawyerSkill}% for every point your lawyers are better or worse than theirs.`,
      "What counts is who you both employ at the trial. Until then both sides' lawyers are tied up, so neither can sue anybody else.",
      "The case is heard in front of everybody after the fight, in its last week.",
      "You get the fine, a share of all their cash. Every further crime proven adds less.",
    ],
    children: ["prosecute-manager", "jail"],
  },
  jail: {
    title: "Jail",
    summary: "A bad verdict can put a manager in jail for some weeks.",
    points: ["They have no time of their own.", "Their thugs, hitmen and drug dealers leave them."],
  },
  winning: {
    title: "Winning",
    summary: `Three ways to win, open from week ${availableFromWeek}. Each attempt is announced to everybody.`,
    points: ["The last manager who has not given up also wins."],
    children: [
      "wealth-victory",
      "sinister-victory",
      "domination-victory",
      "stopping-a-victory",
      "give-up",
    ],
  },
  "stopping-a-victory": {
    title: "Stopping a Victory",
    summary: `An attempt is decided ${weeksUntilVictoryIsDecided} weeks after it is announced, before the fight, with what everybody has then.`,
    points: [
      "Until then, anybody who can help and is free looks for work: a Lawyer against a Wealth Victory, a Thug or Hitman against a Sinister Victory.",
    ],
    children: ["lawyer", "thug", "hitman"],
  },
});
