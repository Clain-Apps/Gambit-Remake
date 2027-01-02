import {
  calculateSkillfulMoveChance,
  overtrainedExhaustion,
  skillfulMoves,
} from "@/fight-simulation/fighter-capabilities";
import { kickInjuryRules } from "@/fight-simulation/land-strikes";
import { injuryRules } from "@/shared-game-rules/injury-rules";
import { skillGainChances } from "@/shared-game-rules/skill-rules";
import { calculateTrainingInjuryChance, trainingRules } from "@/shared-game-rules/training-rules";
import { trainingProgressPerGain } from "@/shared-game-rules/ability-outcomes";
import { conditionWinRates, effectsOfOnePoint, winRates } from "../measured-effects";
import { defineTopics } from "../topic";

const { strength, fitness, aggression } = effectsOfOnePoint;
const highestInjuryRisk = calculateTrainingInjuryChance(
  trainingRules.maximumExhaustion - trainingRules.exhaustionPerSession,
);

// What makes a fighter, and what changes them before a fight. Percentages for one point are on an
// ordinary fighter: 3 in everything, 5 intelligence and no skill. Duels are against that same fighter.
export const fighterTopics = defineTopics({
  fighters: {
    title: "Fighters",
    summary:
      "Five stats, mostly secret, make a fighter. Three things go up and down during a fight, and what managers do before it changes their shape.",
    points: ["Their body shows something of their strength and fitness to everybody."],
    children: [
      "strength",
      "fitness",
      "intelligence",
      "aggression",
      "skill",
      "stamina",
      "energy",
      "spirit",
      "fighter-conditions",
      "training",
      "publicity",
      "fighting",
    ],
  },
  strength: {
    title: "Strength",
    summary: "Hits harder, lasts longer and blocks more.",
    points: [
      `Each point: about ${strength.damage}% more damage, ${strength.stamina}% more stamina, ${-strength.speed}% slower.`,
      "The stronger they are than their attacker, the more they block.",
      `With 5 instead of 3 they win ${winRates.strength5}% of duels.`,
    ],
  },
  fitness: {
    title: "Fitness",
    summary: "Moves faster, dodges more and recovers better.",
    points: [
      `Each point: ${fitness.speed}% faster on their feet, and slightly quicker with every move.`,
      `${fitness.stamina}% more stamina, ${fitness.staminaPerRest}% more back from each rest, and energy returns ${fitness.energyRegained}% faster.`,
      "The fitter they are than their attacker, the more they dodge.",
      `With 5 instead of 3 they win ${winRates.fitness5}% of duels.`,
    ],
  },
  intelligence: {
    title: "Intelligence",
    summary: "Makes better choices, but adds no power or speed.",
    points: [
      "Guards when an attack is coming, then hits back. Kicks when there is time for it.",
      "Rests when it is safe, looks behind, and goes for whoever is worn out or facing away.",
      "Remembers where unseen opponents were for longer.",
      `With 10 they win ${winRates.intelligence10}% of duels, and with 1 only ${winRates.intelligence1}%.`,
    ],
  },
  aggression: {
    title: "Aggression",
    summary: "Attacks more and guards less. 3 is ordinary.",
    points: [
      `Each point: ${aggression.damage}% more damage, ${aggression.speed}% faster on their feet, attacks ${-aggression.attackTime}% quicker.`,
      "Above 3 they seldom guard, retreat or look behind. Strong one on one, much less of a help in a crowd.",
      "Below 3 they often just stand there when it is time to attack.",
      `With 8 they win ${winRates.aggression8}% of duels, and with 1 only ${winRates.aggression1}%.`,
    ],
    children: ["rampage"],
  },
  skill: {
    title: "Skill",
    summary: "Now and then pulls off a skillful move. It glows gold.",
    points: [
      `Each point: ${calculateSkillfulMoveChance(1) * 100}% of their punches, kicks, blocks and dodges are skillful, up to ${skillfulMoves.highestChance * 100}%.`,
      `A skillful punch or kick comes with a leap, and does ${Math.round((skillfulMoves.damageFactor - 1) * 100)}% more damage.`,
      "A skillful block or dodge leaves the attacker staggering, wide open for a moment.",
      `They start with 1 to 5, and seldom learn more: ${skillGainChances.training}% of training sessions and ${skillGainChances.fight}% of fights add 1 for good.`,
      `With 5 they win ${winRates.skill5}% of duels against somebody without any, and with 10 ${winRates.skill10}%.`,
    ],
    children: ["training", "counterattack"],
  },
  stamina: {
    title: "Stamina",
    summary: "How much more a fighter can take. At zero they are knocked out.",
    points: ["Every punch and kick that lands takes some.", "Only resting gets it back."],
    children: ["resting"],
  },
  energy: {
    title: "Energy",
    summary: "Runs from 0 to 10, and is spent on attacks and running.",
    points: [
      "A punch costs 3 and a kick 4. It comes back by itself, and faster at rest.",
      "With little of it, attacks are weaker and slower, and they have to catch their breath.",
    ],
    children: ["resting"],
  },
  spirit: {
    title: "Spirit",
    summary: "Their courage in this fight, from 0 to 5. It starts at 3.",
    points: [
      "Goes up when their attacks land or are avoided by them, and makes them bolder.",
      "Goes down when they are hit, and makes them keep away.",
    ],
    children: ["retreating", "rampage"],
  },
  training: {
    title: "Training",
    summary: "Builds a fighter up for good, but wears them out for now.",
    points: [
      `Every ${trainingProgressPerGain} points of training add 1 to strength or fitness, at random. Unused points carry over.`,
      `A session that goes well also has a ${skillGainChances.training}% chance to add 1 to skill.`,
      `Each session adds ${trainingRules.exhaustionPerSession}% exhaustion, up to ${trainingRules.maximumExhaustion}%. ${trainingRules.recoveredEachWeek}% goes away each week.`,
      `Injury risk is ${trainingRules.injuryChance.whenFresh}% when fresh and up to ${highestInjuryRisk}% when nearly worn out.`,
      "Training an injured fighter is much riskier. Stop in time.",
    ],
    children: ["train-fighter", "exhausted", "injured", "schedule"],
  },
  "fighter-conditions": {
    title: "Shape for a Fight",
    summary:
      "What has been done to a fighter before the fight. A fighter cannot see it coming, but it shows in how they fight.",
    children: ["doped", "injured", "sick", "hallucinating", "exhausted", "take-a-dive"],
  },
  doped: {
    title: "Doped",
    summary: "Much stronger for this week's fight, at the risk of an overdose.",
    points: [
      "30% more strength plus 1 point, 20% more fitness plus 0.8, and 3 more aggression, 1 of which they keep for good.",
      `Against an equal they win ${conditionWinRates.doped}% of the time.`,
    ],
    children: ["dope-fighter"],
  },
  injured: {
    title: "Injured",
    summary: "Cannot get back to full health, and is in pain all fight.",
    points: [
      "They can never have more than 70% of their stamina, and move 10% slower.",
      "After taking a hit they may flinch, unable to do anything for a moment.",
      `An assault or training can injure, and so can any kick that lands in a fight: ${kickInjuryRules.chance * 100} in 100.`,
      `It lasts for this week and ${injuryRules.furtherWeeksInjured} more. Somebody already injured is likelier to be hurt again, which starts it over: ${kickInjuryRules.chanceWhenInjured * 100} in 100 for each kick.`,
      `Against an equal they win ${conditionWinRates.injured}% of the time.`,
    ],
    children: ["assault-fighter", "training"],
  },
  sick: {
    title: "Sick",
    summary: "Poisoned. Stops to throw up in the middle of the fight.",
    points: [
      "They feel it coming a moment before. A clever fighter gets clear first, then stands helpless while they throw up.",
      `Against an equal they win ${conditionWinRates.sick}% of the time.`,
    ],
    children: ["poison-fighter"],
  },
  hallucinating: {
    title: "Hallucinating",
    summary: "Poisoned. Sees things that are not there.",
    points: [
      "In spells of a few seconds they punch, kick, guard and duck at nobody, lose their nerve, and barely notice who is really there.",
      "A real exchange of blows can set off a rampage in which they are faster still and do not tire.",
      `Against an equal they win ${conditionWinRates.hallucinating}% of the time.`,
    ],
    children: ["poison-fighter"],
  },
  exhausted: {
    title: "Exhausted",
    summary: "Trained too much. Looks worn out all fight.",
    points: [
      `From ${overtrainedExhaustion}% exhaustion they can never have more than 70% of their energy.`,
      `Against an equal they win ${conditionWinRates.exhausted}% of the time.`,
      `${trainingRules.recoveredEachWeek}% of it goes away each week.`,
    ],
    children: ["training"],
  },
});
