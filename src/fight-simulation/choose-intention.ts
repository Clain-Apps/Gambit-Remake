import type { FightingFighter, Intention, Plan } from "./fight-state";
import { steadySpirit } from "./fighter-capabilities";
import type { Situation } from "./read-situation";
import type { Chance } from "./seeded-chance";
import { blend, limitToShare } from "./number-ranges";
import { chooseByWeight, weighOption, type Option, type WeightedChoice } from "./weighted-choice";

// What the fighter is trying to achieve. The intention stays while single actions come and go, so a
// fighter who runs keeps running until it is safe, and only then rests.

const planMilliseconds: Record<Intention, [shortest: number, longest: number]> = {
  engage: [900, 2000],
  defend: [500, 1100],
  observe: [600, 1500],
  reposition: [600, 1300],
  escape: [900, 1800],
  recover: [900, 1800],
};

const averageAggression = 3;

export function chooseIntention(
  fighter: FightingFighter,
  situation: Situation,
  now: number,
  chance: Chance,
): { plan: Plan; choice: WeightedChoice<Intention> } {
  const options = [
    weighEngaging(fighter, situation),
    weighDefending(situation),
    weighObserving(fighter, situation),
    weighRepositioning(situation),
    weighEscaping(fighter, situation, now),
    weighRecovering(fighter, situation),
  ];
  const isFirstPlan = fighter.plan.startedAt < 0;
  const consideredOptions = isFirstPlan
    ? options
    : options.map((option) => addCommitment(option, fighter.plan, situation, now));
  const choice = chooseByWeight(consideredOptions, readDecisiveness(situation), "observe", chance);

  const [shortest, longest] = planMilliseconds[choice.chosen];
  const isSamePlan = !isFirstPlan && choice.chosen === fighter.plan.intention;
  return {
    choice,
    plan: {
      intention: choice.chosen,
      opponentId: situation.opponent?.id ?? null,
      startedAt: isSamePlan ? fighter.plan.startedAt : now,
      reconsiderAt: now + chance.pickNumber(shortest, longest),
    },
  };
}

export function readDecisiveness({ capabilities }: Situation): number {
  return 1 + 1.5 * capabilities.judgement;
}

// Makes a fighter see a plan through while it still makes sense, without forcing them to.
function addCommitment(
  option: Option<Intention>,
  { intention, startedAt }: Plan,
  { danger, recoveryNeed }: Situation,
  now: number,
): Option<Intention> {
  if (option.name !== intention || option.weight === 0) return option;
  const fading = Math.max(0, 1 - (now - startedAt) / 6000);

  // Running and resting stop making sense once the fighter is safe, or rested.
  function readRelevance(): number {
    if (intention === "escape") return danger * 1.6;
    return intention === "recover" ? recoveryNeed * 1.4 : 0.8;
  }

  const commitment = 30 * fading * readRelevance();
  return {
    ...option,
    weight: option.weight + commitment,
    considerations: [
      ...option.considerations,
      { reason: "Already set on this", amount: commitment },
    ],
  };
}

function weighEngaging(fighter: FightingFighter, situation: Situation): Option<Intention> {
  const { opponent, capabilities, surrounded, tiredness, hurt, isTrapped } = situation;
  const { aggression, judgement, isRampaging } = capabilities;
  if (opponent === null) return weighOption("engage", []);
  return weighOption("engage", [
    ["Ready to fight", 10],
    ["Aggression", aggression * 7],
    ["Confidence", (fighter.spirit - steadySpirit) * 5],
    ["Sees an opening", opponent.opening * 60],
    ["Opponent is hurt", (1 - opponent.staminaShare) * (15 * judgement + 3 * aggression)],
    ["Judges their own chances", (opponent.odds - 0.5) * 90],
    ["Tired", -tiredness * (5 + 85 * judgement)],
    ["Hurt", -hurt * 45 * judgement],
    ["Caught between opponents", -surrounded * 60],
    ["Opponent is far away", -limitToShare(opponent.gap / 400) * 15],
    ["Nowhere to run", isTrapped ? 40 : 0],
    ["On a rampage", isRampaging ? 400 : 0],
    ["Tired of waiting", readImpatience(situation)],
    ["Taking a dive", fighter.condition.isTakingADive && !isRampaging ? -25 : 0],
  ]);
}

function weighDefending(situation: Situation): Option<Intention> {
  const { opponent, capabilities, incomingAttack, surrounded, tiredness, hurt } = situation;
  const { aggression, judgement, isRampaging } = capabilities;
  const isPossible = opponent !== null && opponent.gap < 70 && opponent.isInSight;
  if (!isPossible || isRampaging) return weighOption("defend", []);
  return weighOption("defend", [
    ["Knows how to guard", 5 + 40 * judgement],
    ["Aggression", (averageAggression - aggression) * 5],
    ["Attack is coming", incomingAttack ? 5 + 45 * judgement : 0],
    ["Is their target", opponent.isTargetingMe ? 5 + 12 * judgement : 0],
    ["Opponent is on a rampage", opponent.isRampaging ? 35 * judgement : 0],
    ["Hurt or tired", Math.max(tiredness, hurt) * 18 * judgement],
    ["Opponent is wide open", -opponent.opening * 60],
    ["Caught between opponents", -surrounded * 30],
    ["Tired of waiting", -readImpatience(situation)],
  ]);
}

function weighObserving(fighter: FightingFighter, situation: Situation): Option<Intention> {
  const { capabilities, othersAreFighting, danger, opponent, opponentsLeft } = situation;
  const { aggression, judgement, isRampaging } = capabilities;
  if (isRampaging) return weighOption("observe", []);
  return weighOption("observe", [
    ["Takes stock", 18],
    ["Aggression", (averageAggression - aggression) * 8],
    ["Lets the others fight it out", othersAreFighting ? 55 * judgement : 0],
    ["No hurry with this many left", Math.min(2, opponentsLeft - 1) * 14 * judgement],
    ["In danger", -danger * 35],
    ["Opponent is wide open", -(opponent?.opening ?? 0) * 20],
    ["Tired of waiting", -readImpatience(situation)],
    ["Taking a dive", fighter.condition.isTakingADive ? 60 : 0],
  ]);
}

function weighRepositioning(situation: Situation): Option<Intention> {
  const { capabilities, surrounded, crowdedByEdge, danger, hurt, isTrapped, opponents } = situation;
  const { aggression, judgement, isRampaging } = capabilities;
  if (opponents.length === 0 || isTrapped || isRampaging) return weighOption("reposition", []);
  return weighOption("reposition", [
    ["Caught between opponents", surrounded * 110],
    ["Back to the edge", crowdedByEdge * danger * 40 * judgement],
    ["Protects an injury", hurt * danger * 25 * judgement],
    ["Aggression", -aggression * 3],
    ["Tired of waiting", -readImpatience(situation)],
  ]);
}

function weighEscaping(
  fighter: FightingFighter,
  situation: Situation,
  now: number,
): Option<Intention> {
  const { capabilities, danger, hurt, isTrapped, opponent, opponents } = situation;
  const { aggression, judgement, isRampaging, isHallucinating } = capabilities;
  if (opponent === null || isTrapped || isRampaging) return weighOption("escape", []);
  const urgency = limitToShare(danger * 1.4);
  return weighOption("escape", [
    ["Lost their nerve", Math.max(0, steadySpirit - fighter.spirit) * 16 * urgency],
    ["Badly hurt", limitToShare((hurt - 0.4) / 0.6) * blend(35, 65, judgement) * urgency],
    ["Just took a hit", now - fighter.lastTookHitAt < 1500 ? 14 * urgency : 0],
    ["Opponent is on a rampage", opponent.isRampaging ? (10 + 40 * judgement) * urgency : 0],
    ["Seeing things", isHallucinating ? 25 : 0],
    ["Aggression", (averageAggression - aggression) * 5 - 5],
    ["Nobody else left to do the work", opponents.length === 1 ? -10 : 0],
    ["Tired of waiting", -readImpatience(situation)],
  ]);
}

function weighRecovering(fighter: FightingFighter, situation: Situation): Option<Intention> {
  const { capabilities, recoveryNeed, recoverySafety, opponent } = situation;
  if (capabilities.isRampaging) return weighOption("recover", []);
  return weighOption("recover", [
    ["Needs a rest, and has the room", recoveryNeed * recoverySafety * 170],
    ["Aggression", -capabilities.aggression * 3],
    ["Opponent is wide open", -(opponent?.opening ?? 0) * 25],
    ["Tired of waiting", -readImpatience(situation)],
  ]);
}

// Stops two careful fighters from circling each other until time runs out.
function readImpatience({ secondsSinceCombat }: Situation): number {
  return Math.min(60, Math.max(0, secondsSinceCombat - 5) * 4);
}
