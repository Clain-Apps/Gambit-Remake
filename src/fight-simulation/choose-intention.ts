import type { FightingFighter, Intention, Plan } from "./fight-state";
import { averageAggression, steadySpirit } from "./fighter-capabilities";
import { isEasyTarget, type Situation } from "./read-situation";
import type { Chance } from "./seeded-chance";
import { blend, limitToShare } from "./number-ranges";
import { chooseByWeight, weighOption, type Option, type WeightedChoice } from "./weighted-choice";

// What the fighter is trying to achieve. The intention stays while single actions come and go, so a
// fighter who runs keeps running until it is safe, and only then rests.
//
// Judgement is what separates clever fighters from stupid ones here. A clever one lets a ready
// opponent attack first and strikes back while they recover, stays off the strong, and picks on the
// weak. A stupid one goes for whoever is nearest, whatever state either of them is in.

const planMilliseconds: Record<Intention, [shortest: number, longest: number]> = {
  engage: [900, 2000],
  defend: [500, 1100],
  observe: [600, 1500],
  reposition: [600, 1300],
  escape: [900, 1800],
  recover: [900, 1800],
};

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
    weighRecovering(situation),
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
  return 1 + 0.9 * capabilities.judgement;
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
  const { opponent, capabilities, surrounded, tiredness, hurt, discouraged } = situation;
  const { isTrapped, othersAreFighting, justStoppedAttackBy, outmatched, recoveryNeed } = situation;
  const { eagerness, judgement, isRampaging } = capabilities;
  if (opponent === null) return weighOption("engage", []);
  const isEasyHit = canStrikeFromBehind(situation) || canGangUp(situation);
  return weighOption("engage", [
    ["Ready to fight", 10],
    ["Aggression", eagerness * 7],
    // Poor judgement goes by how it feels.
    ["Confidence", (fighter.spirit - steadySpirit) * blend(7, 5, judgement)],
    // Against somebody better, the clever use of an opening is to get away.
    [
      "Sees an opening",
      opponent.opening * (isEasyHit ? 110 : blend(110, 20, outmatched * judgement)),
    ],
    ["Just blocked, so can counter", justStoppedAttackBy === "block" ? 30 : 0],
    ["Just dodged, so is off balance", justStoppedAttackBy === "dodge" ? -15 : 0],
    ["Would rather counter than attack first", -opponent.readiness * 50 * judgement],
    [
      "Lets the others wear them out first",
      othersAreFighting &&
      !opponent.isTargetingMe &&
      !canStrikeFromBehind(situation) &&
      !canGangUp(situation)
        ? -opponent.vigour * 90 * judgement
        : 0,
    ],
    [
      "Can strike from behind",
      canStrikeFromBehind(situation) ? 170 * judgement * (1 - recoveryNeed) : 0,
    ],
    [
      "In no shape for a cheap shot",
      canStrikeFromBehind(situation) ? -150 * judgement * recoveryNeed : 0,
    ],
    ["Opponent is hurt", (1 - opponent.staminaShare) * (15 * judgement + 3 * eagerness)],
    ["Will not let them get away", opponent.weariness * 30 * judgement],
    ["Judges their own chances", canGangUp(situation) ? 0 : (opponent.odds - 0.5) * 100],
    ["Helps bring down the main threat", canGangUp(situation) ? 90 * judgement : 0],
    [
      "Will not face the main threat alone",
      isFacingMainThreatAlone(situation) ? -70 * judgement * (1 - opponent.opening) : 0,
    ],
    ["Opponent is on a rampage", opponent.isRampaging && !isEasyHit ? -60 * judgement : 0],
    // One free hit is worth the last of anybody's breath.
    ["Tired", -tiredness * (5 + (isEasyHit ? 20 : 60) * judgement)],
    ["Hurt", -hurt * 20 * judgement],
    ["Has the chance to rest first", -readChanceToRest(situation) * 200],
    ["Lost their nerve", -discouraged * 35 * judgement],
    ["Caught between opponents", -surrounded * 60],
    ["Opponent is far away", -limitToShare(opponent.gap / 400) * 15],
    ["Nowhere to run", isTrapped ? 40 : 0],
    ["On a rampage", isRampaging ? 400 : 0],
    ["Tired of waiting", readImpatience(situation)],
    [
      "Taking a dive, so will not press",
      situation.capabilities.isDiving && (opponent.opening > 0.3 || opponent.isStunned) ? -150 : 0,
    ],
  ]);
}

// An easy hit, as long as going for it does not mean walking in between two opponents.
function canStrikeFromBehind({ opponent, surrounded }: Situation): boolean {
  return opponent !== null && isEasyTarget(opponent) && surrounded < 0.2;
}

// Two against one is the best chance anybody gets against somebody much stronger.
export function canGangUp({ opponent, mainThreat }: Situation): boolean {
  return mainThreat !== null && opponent?.id === mainThreat.id && mainThreat.isOccupied;
}

function isFacingMainThreatAlone({ opponent, mainThreat }: Situation): boolean {
  return mainThreat !== null && opponent?.id === mainThreat.id && !mainThreat.isOccupied;
}

function weighDefending(situation: Situation): Option<Intention> {
  const { opponent, capabilities, incomingAttack, surrounded, tiredness, hurt } = situation;
  const { energyLead, escapeLead, isEngaged, recoveryNeed } = situation;
  const { eagerness, judgement, isRampaging } = capabilities;
  const isPossible = opponent !== null && opponent.gap < 70 && opponent.isInSight;
  if (!isPossible || isRampaging) return weighOption("defend", []);
  const isTheirTarget = opponent.isTargetingMe;
  return weighOption("defend", [
    ["Knows how to guard", 5 + 25 * judgement],
    ["Aggression", (averageAggression - eagerness) * 5],
    ["Waits to counter", isTheirTarget ? opponent.readiness * 55 * judgement : 0],
    ["Attack is coming", incomingAttack ? 5 + 45 * judgement : 0],
    ["Opponent is on a rampage", opponent.isRampaging ? 35 * judgement : 0],
    ["Too late to run from the rampage", opponent.isRampaging && isEngaged ? 60 * judgement : 0],
    [
      "Could not get away, so covers up",
      isTheirTarget ? Math.max(0, -escapeLead) * recoveryNeed * 70 * judgement : 0,
    ],
    ["Hurt or tired", Math.max(tiredness, hurt) * 18 * judgement],
    [
      "Lets them tire themselves out",
      isTheirTarget ? Math.max(0, -energyLead) * 90 * judgement : 0,
    ],
    ["Opponent is wide open", -opponent.opening * 90],
    ["Caught between opponents", -surrounded * 30],
    ["Tired of waiting", -readImpatience(situation)],
  ]);
}

function weighObserving(fighter: FightingFighter, situation: Situation): Option<Intention> {
  const { capabilities, othersAreFighting, danger, opponent, opponentsLeft } = situation;
  const { eagerness, judgement, isRampaging } = capabilities;
  if (isRampaging) return weighOption("observe", []);
  return weighOption("observe", [
    ["Takes stock", 18],
    ["Aggression", (averageAggression - eagerness) * 8],
    [
      "Lets the others wear each other out",
      othersAreFighting && !canStrikeFromBehind(situation) && !canGangUp(situation)
        ? 80 * judgement
        : 0,
    ],
    ["No hurry with this many left", Math.min(2, opponentsLeft - 1) * 22 * judgement],
    ["In danger", -danger * 35],
    ["Opponent is wide open", -(opponent?.opening ?? 0) * 50],
    ["Tired of waiting", -readImpatience(situation)],
  ]);
}

function weighRepositioning(situation: Situation): Option<Intention> {
  const { capabilities, surrounded, crowdedByEdge, danger, hurt, isTrapped } = situation;
  const { eagerness, judgement, isRampaging } = capabilities;
  if (situation.opponents.length === 0 || isTrapped || isRampaging) {
    return weighOption("reposition", []);
  }
  // Being in between others only matters if one of them is coming.
  // It can also wait for a cheap shot, for somebody in good shape.
  const reasonToMove =
    (1 - limitToShare(readChanceToRest(situation) * 2)) *
    (canStrikeFromBehind(situation) ? situation.recoveryNeed : 1);
  return weighOption("reposition", [
    ["Caught between opponents", surrounded * 110 * reasonToMove],
    [
      "Wants everybody on one side",
      situation.standingBetween * 320 * judgement ** 2 * reasonToMove,
    ],
    ["Back to the edge", crowdedByEdge * danger * 40 * judgement],
    ["Protects an injury", hurt * danger * 25 * judgement],
    ["Aggression", -eagerness * 3],
    ["Opponent is wide open", -(situation.opponent?.opening ?? 0) * 40],
    ["Tired of waiting", -readImpatience(situation)],
  ]);
}

function weighEscaping(
  fighter: FightingFighter,
  situation: Situation,
  now: number,
): Option<Intention> {
  const { capabilities, danger, hurt, tiredness, discouraged, isTrapped, opponent } = situation;
  const { justStoppedAttackBy, outmatched, escapeLead, isEngaged, recoveryNeed } = situation;
  const { eagerness, judgement, isRampaging, isHallucinating } = capabilities;
  if (opponent === null || isTrapped || isRampaging) return weighOption("escape", []);
  if (fighter.isGettingClear) return weighOption("escape", [["About to be sick", 400]]);
  const urgency = limitToShare(danger * 1.4);
  const weakness = Math.max(tiredness, hurt * 0.8, discouraged);
  const isPressed = opponent.isTargetingMe && opponent.gap < 70;
  return weighOption("escape", [
    [
      "Lost their nerve",
      Math.max(0, steadySpirit - fighter.spirit) * blend(26, 13, judgement) * urgency,
    ],
    ["Badly hurt", limitToShare((hurt - 0.4) / 0.6) * blend(35, 50, judgement) * urgency],
    [
      "Too weak to face somebody strong",
      weakness * opponent.vigour * 45 * judgement * urgency * opponent.readiness,
    ],
    [
      "Will not face the main threat alone",
      isFacingMainThreatAlone(situation) ? 50 * judgement * urgency : 0,
    ],
    ["Just dodged, so can slip away", justStoppedAttackBy === "dodge" ? 30 : 0],
    [
      "Uses the opening to get away",
      isPressed ? opponent.opening * Math.max(outmatched, recoveryNeed * 0.5) * 200 * judgement : 0,
    ],
    [
      "Can outrun them and rest",
      isPressed ? Math.max(0, escapeLead) * Math.max(hurt, outmatched) * 200 * judgement : 0,
    ],
    ["Would only be hit in the back", isPressed ? Math.min(0, escapeLead) * 110 * judgement : 0],
    ["Just took a hit", now - fighter.lastTookHitAt < 1500 ? 14 * urgency : 0],
    [
      "Keeps clear of the rampage",
      opponent.isRampaging && !isEngaged ? (10 + 50 * judgement) * urgency : 0,
    ],
    ["The rampage would run them down", opponent.isRampaging && isEngaged ? -80 * judgement : 0],
    ["Can leave them to each other", situation.canLeaveThemToIt ? 85 * judgement : 0],
    ["Can rest right here", -readChanceToRest(situation) * 60],
    ["Seeing things", isHallucinating ? 45 : 0],
    ["Aggression", (averageAggression - eagerness) * 5 - 5],
    ["Opponent is wide open", -opponent.opening * 30 * (1 - outmatched)],
    ["Nobody else left to do the work", situation.opponents.length === 1 ? -10 : 0],
    ["Tired of waiting", -readImpatience(situation)],
  ]);
}

function weighRecovering(situation: Situation): Option<Intention> {
  const { capabilities, recoveryNeed, recoverySafety, opponent } = situation;
  if (capabilities.isRampaging) return weighOption("recover", []);
  return weighOption("recover", [
    ["Needs a rest, and has the room", recoveryNeed * recoverySafety * 170],
    ["Nobody is coming for them", readChanceToRest(situation) * 180],
    ["Aggression", -capabilities.eagerness * 3],
    ["Opponent is wide open", -(opponent?.opening ?? 0) * 40],
    ["Tired of waiting", -readImpatience(situation)],
  ]);
}

// A fighter whom nobody is after can rest where they are, even with others close by. It takes good
// judgement to notice. The square root makes even the last of a recovery worth staying for, so that
// they do not walk back into the fight one hit from being knocked out.
function readChanceToRest(situation: Situation): number {
  const { isLeftAlone, recoveryNeed, recoverySafety, secondsSinceStart, capabilities } = situation;
  if (!isLeftAlone) return 0;
  // Late in a fight somebody has to finish it, or clever fighters would take turns to rest.
  const timeLeft = 1 - limitToShare((secondsSinceStart - 60) / 40);
  return Math.sqrt(recoveryNeed) * recoverySafety * capabilities.judgement * timeLeft;
}

// Stops two careful fighters from circling each other until time runs out. It is at its strongest
// from the start of a fight until their first exchange. While others are busy wearing each other out,
// waiting is the clever thing to do.
function readImpatience(situation: Situation): number {
  const { secondsSinceCombat, secondsSinceStart, othersAreFighting, capabilities } = situation;
  const impatience = Math.min(80, Math.max(0, secondsSinceCombat - 4) * 6);
  const wantsToEndIt = Math.min(50, Math.max(0, secondsSinceStart - 50));
  return wantsToEndIt + impatience * (othersAreFighting ? 1 - capabilities.judgement : 1);
}
