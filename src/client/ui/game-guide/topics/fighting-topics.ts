import { stunRules } from "@/fight-simulation/land-strikes";
import { readAttackCost } from "@/fight-simulation/fighter-capabilities";
import { defineTopics } from "../topic";

const stunPercentage = Math.round(stunRules.chance * 100);
const wornDownPercentage = Math.round((stunRules.chance + stunRules.extraChanceWhenWornDown) * 100);
const wornDownStamina = Math.round(stunRules.wornDownStaminaShare * 100);

// How a fight goes. docs/Fight Simulation.md says the same for whoever changes the code.
export const fightingTopics = defineTopics({
  fighting: {
    title: "How Fighting Works",
    summary:
      "Fighters think for themselves, with two attacks: a quick punch and a heavy kick. Timing decides it. Nobody can steer them, and no winner is picked in advance.",
    points: [
      "An attack is blocked, dodged or taken. A fighter who is busy, or looks the other way, can do little about it.",
      "Stamina runs out: knocked out. Energy and spirit decide how well they go on.",
    ],
    children: [
      "punch",
      "kick",
      "timing",
      "blocking-and-dodging",
      "openings",
      "fighter-thinking",
      "retreating",
      "rampage",
      "crowds",
      "end-of-fight",
    ],
  },
  punch: {
    title: "Punch",
    summary: "The quick attack: it does little damage, but can arrive before anybody is ready.",
    points: [
      `Costs ${readAttackCost("punch")} energy. A kick does twice the damage.`,
      "One that lands leaves the target reeling, unable to act for about a second.",
      "More often blocked than dodged, and a block invites a counterattack.",
      "Any punch can leave its target stunned.",
    ],
    children: ["stun", "counterattack", "punch-barrage", "timing"],
  },
  kick: {
    title: "Kick",
    summary:
      "The heavy attack: twice the damage of a punch, but slow to start and to recover from.",
    points: [
      `Costs ${readAttackCost("kick")} energy.`,
      "A long wind-up gives the target time to strike first, which stops the kick.",
      "A long recovery gives the target time to get away, or to hit back.",
      "Less often blocked than a punch, and more often dodged.",
    ],
    children: ["finishing", "openings", "timing"],
  },
  finishing: {
    title: "Finishing Blows",
    summary:
      "A fighter low on stamina, energy and spirit looks to get away and recover. A clever opponent knows it, and kicks while they still can.",
    points: [
      "The more intelligent the attacker, the more a worn out target draws the kick.",
      "Stupid fighters mostly keep punching, and let the chance go.",
    ],
    children: ["retreating", "stun", "intelligence"],
  },
  timing: {
    title: "Timing",
    summary:
      "Every move has a wind-up and a recovery. Whoever is free first gets the next say, and being hit interrupts anything.",
    points: [
      "Usually a blocked or dodged attack leaves the attacker open longer than the defender: the chance to counter.",
      "A kick takes about twice as long to start as a punch, and longer to recover from.",
      "Speed, energy, aggression and rampages all change how long moves take.",
    ],
    children: ["punch-barrage", "counterattack", "openings", "fitness"],
  },
  "punch-barrage": {
    title: "Barrage of Punches",
    summary:
      "A fast enough attacker is ready to punch again before a slow target has recovered. The target is then stuck taking punch after punch.",
    points: [
      "The target cannot guard, hit back or get away, and only rarely blocks or dodges.",
      "Speed comes from fitness and aggression. A rampage, or a tired target, makes it far more likely.",
      "It ends when a punch is blocked or dodged, the attacker runs low on energy, or the target goes down.",
    ],
    children: ["rampage", "aggression", "fitness", "energy"],
  },
  stun: {
    title: "Stunned",
    summary:
      "Now and then a punch leaves its target dazed for about half a second, on top of the time it takes to recover from the hit.",
    points: [
      `A ${stunPercentage}% chance for every punch that lands, and ${wornDownPercentage}% when the target has under ${wornDownStamina}% stamina left.`,
      "While stunned they cannot block or dodge.",
      "An intelligent or aggressive attacker who sees it is likely to kick.",
    ],
  },
  "blocking-and-dodging": {
    title: "Blocking and Dodging",
    summary:
      "The two ways of not getting hurt. Strength blocks, fitness dodges, each compared with the attacker.",
    points: [
      "Punches are mostly blocked, and kicks mostly dodged.",
      "After a block a fighter is more likely to hit back. After a dodge they are more likely to get away.",
      "Intelligence helps only a little. It matters far more for choosing when to guard.",
      "Good spirit helps, and having almost no energy hurts.",
    ],
    children: ["guarding", "counterattack", "defending-while-busy", "strength", "fitness"],
  },
  guarding: {
    title: "Guarding",
    summary:
      "A fighter with their guard up stops most attacks from an equal. Without it, they stop far fewer.",
    points: [
      "Against a punch from an equal, a guard is hit about 1 time in 7. Somebody only standing there is hit about half the time.",
      "An attack from behind gets through any guard.",
    ],
    children: ["defending-while-busy"],
  },
  "defending-while-busy": {
    title: "Caught Off Guard",
    summary: "How well somebody blocks and dodges depends on what they are busy with.",
    points: [
      "Guarding, blocking or dodging: fully able. Backing away: a bit under half. Only standing there: about a fifth.",
      "Resting: about half of standing there, and a little more for every point of intelligence.",
      "Still reeling from a hit: hardly at all, and not at all at first or while stunned.",
      "Attacking, or facing away: not at all.",
    ],
    children: ["resting", "stun", "attacks-from-behind"],
  },
  counterattack: {
    title: "Counterattack",
    summary:
      "An attack that is stopped leaves the attacker open for longer than the block or dodge took. That is the moment to hit back.",
    points: [
      "Just long enough for a punch after a punch, or a kick after a kick.",
      "Clever fighters wait for it. Stupid ones attack into a guard.",
      "Stopping an attack also lifts the defender's spirit.",
    ],
  },
  openings: {
    title: "Openings",
    summary:
      "Somebody recovering from an attack, reeling from a hit, resting or looking away is open. That is when a kick is worth its slowness.",
    points: [
      "Intelligent fighters notice openings, and only kick if there is time for it.",
      "Stupid fighters barely notice.",
    ],
    children: ["kick", "stun", "attacks-from-behind", "resting"],
  },
  "attacks-from-behind": {
    title: "From Behind",
    summary: "An attack from behind cannot be blocked or dodged.",
    points: [
      "Fighters only see what they face, and remember where they last saw the rest.",
      "Clever fighters look behind often, and turn to face danger before they rest.",
      "A hit from behind tells them who is there.",
    ],
    children: ["crowds"],
  },
  "fighter-thinking": {
    title: "How Fighters Think",
    summary:
      "A fighter sees, judges, decides what they want, then acts. Their stats shape every step, and chance picks between good and bad ideas.",
    points: [
      "What they want: to attack, guard, watch, move, get away or rest.",
      "Intelligence favours the better idea, and makes dangers and chances clearer.",
      "Nobody starts by waiting: they go for each other as soon as the fight is called.",
    ],
    children: ["intelligence", "aggression", "spirit", "openings"],
  },
  retreating: {
    title: "Getting Away",
    summary:
      "A fighter low on stamina, energy or spirit tries to break off and recover before going again.",
    points: [
      "A clever fighter backs off facing the opponent, and only turns to run when nobody can punish it.",
      "Whoever is quicker and has more energy wins the chase.",
      "A stupid fighter turns their back and runs, or rests right in front of somebody.",
    ],
    children: ["resting", "energy", "spirit", "stamina"],
  },
  resting: {
    title: "Resting",
    summary:
      "Catching their breath is the only way to get stamina back, and it leaves a fighter open.",
    points: [
      "A rest gives back energy, some stamina and, if low, a point of spirit.",
      "Only a finished rest counts. Fitter fighters rest faster and get more out of it.",
      "Clever fighters get up when they see somebody coming.",
    ],
    children: ["defending-while-busy", "fitness"],
  },
  rampage: {
    title: "Rampage",
    summary:
      "A burst of fury lasting 5 seconds: harder hits and faster moves, with no thought for defence or energy.",
    points: [
      "It can start after taking a hit or landing a kick. Aggression and spirit make it likelier.",
      "A rampaging fighter never guards or rests.",
      "Clever fighters keep clear, or guard until it wears off.",
    ],
    children: ["aggression", "spirit", "punch-barrage"],
  },
  crowds: {
    title: "Crowded Fights",
    summary:
      "With three or more fighters, where you stand and who you pick matter as much as strength.",
    points: [
      "Clever fighters avoid being surrounded, and let others wear each other out.",
      "They go for turned backs, and gang up on somebody far stronger than the rest.",
      "Aggression helps much less in a crowd than one on one.",
    ],
    children: ["attacks-from-behind", "intelligence", "aggression"],
  },
  "end-of-fight": {
    title: "How a Fight Ends",
    summary: "The last fighter standing wins. A draw is possible, but rare.",
    points: [
      "An attack still counts if it lands as the attacker is knocked out.",
      "If the last two knock each other out, or time runs out, it is a draw.",
    ],
  },
});
