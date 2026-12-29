import type { FightingFighter, Intention } from "./fight-state";
import { maximumEnergy } from "./fighter-capabilities";
import { canGangUp, readDecisiveness } from "./choose-intention";
import { isEasyTarget, type Situation } from "./read-situation";
import type { Chance } from "./seeded-chance";
import { limitToShare } from "./number-ranges";
import { chooseByWeight, weighOption, type Option, type WeightedChoice } from "./weighted-choice";

// The next thing a fighter does towards their intention. Only actions that are physically possible
// are offered.
export type ActionName =
  | "punch"
  | "kick"
  | "swing-at-nothing"
  | "kick-at-nothing"
  | "guard-at-nothing"
  | "duck-at-nothing"
  | "guard"
  | "approach"
  | "charge"
  | "make-room"
  | "back-away"
  | "find-better-position"
  | "flee"
  | "rest"
  | "look-behind"
  | "turn-round"
  | "wander"
  | "do-nothing"
  | "watch";

export function chooseAction(
  fighter: FightingFighter,
  situation: Situation,
  intention: Intention,
  chance: Chance,
): WeightedChoice<ActionName> {
  const chanceOfDoingNothing =
    intention === "engage" ? situation.capabilities.passiveness ** 2 * 0.45 : 0;
  if (chanceOfDoingNothing > 0 && chance.happens(chanceOfDoingNothing)) {
    const option = weighOption<ActionName>("do-nothing", [["Has no fight in them", 100]]);
    return { chosen: option.name, options: [{ ...option, probability: chanceOfDoingNothing }] };
  }
  const { isHallucinating, isRampaging } = situation.capabilities;
  // In a rampage they see only too clearly who is really there.
  const isSeeingThings = isHallucinating && !isRampaging;
  const isInReach = situation.opponent?.isInReach === true;
  const options = [
    ...listActionsFor(fighter, situation, intention).map((option) => {
      const paced = favourSamePace(option, fighter);
      const isAttack = paced.name === "punch" || paced.name === "kick";
      // Somebody taking a dive leaves the kick alone, as it might finish the job.
      if (fighter.condition.isTakingADive && paced.name === "kick") {
        return { ...paced, weight: paced.weight * 0.1 };
      }
      // Somebody who is really there is easily missed among what is not.
      return isSeeingThings && isAttack ? { ...paced, weight: paced.weight * 0.3 } : paced;
    }),
    weighLookingBehind(situation),
  ];
  if (isSeeingThings && !isInReach) {
    for (const name of [
      "swing-at-nothing",
      "kick-at-nothing",
      "guard-at-nothing",
      "duck-at-nothing",
    ] as const) {
      options.push(weighOption<ActionName>(name, [["Seeing things", 30]]));
    }
  }
  return chooseByWeight(options, readDecisiveness(situation), "watch", chance);
}

// Keeps a fighter from changing pace with every step.
function favourSamePace(option: Option<ActionName>, fighter: FightingFighter): Option<ActionName> {
  if (option.weight === 0 || fighter.activity.movement?.action !== option.name) return option;
  const sameAgain = { reason: "Already on the move", amount: 70 };
  return {
    ...option,
    weight: option.weight + sameAgain.amount,
    considerations: [...option.considerations, sameAgain],
  };
}

function listActionsFor(
  fighter: FightingFighter,
  situation: Situation,
  intention: Intention,
): Option<ActionName>[] {
  const { judgement } = situation.capabilities;
  switch (intention) {
    case "engage":
      if (situation.opponent?.isCrowding) return [weighMakingRoom()];
      return situation.opponent?.isInReach
        ? [weighPunching(situation), weighKicking(situation)]
        : [weighApproaching(situation), weighCharging(situation)];
    case "defend":
      return [weighGuarding(situation), weighBackingAway(situation)];
    case "observe":
      return [weighWatching(situation), weighBackingAway(situation), weighWandering(situation)];
    case "reposition":
      return [
        weighOption("find-better-position", [
          ["Wants a better position", 80],
          ["Would have to turn their back", situation.isSafeToTurn ? 0 : -75 * judgement],
        ]),
        weighRetreatingCarefully(situation),
        weighGuardingOnTheWay(situation),
      ];
    case "escape":
      return [
        weighOption("flee", [
          ["Wants to get away", 90],
          ["Would have to turn their back", situation.isSafeToTurn ? 0 : -110 * judgement],
        ]),
        weighRetreatingCarefully(situation),
        weighGuardingOnTheWay(situation),
      ];
    case "recover":
      return [
        weighResting(fighter, situation),
        weighFindingRoomToRest(situation),
        weighTurningRound(situation),
      ];
  }
}

// Nobody can swing at somebody who is on top of them.
function weighMakingRoom(): Option<ActionName> {
  return weighOption("make-room", [["No room to swing", 100]]);
}

// Quick and cheap, so it suits an opponent who is ready.
function weighPunching(situation: Situation): Option<ActionName> {
  const { opponent, capabilities, tiredness } = situation;
  return weighOption("punch", [
    ["No time for a kick", situation.hasTimeToKick ? 0 : 40 * capabilities.judgement],
    ["Quick and safe", 40],
    ["Opponent is ready", (1 - (opponent?.opening ?? 0)) * 30 * capabilities.judgement],
    ["Saves energy", tiredness * 20 * capabilities.judgement],
  ]);
}

// Slow and heavy, so it suits an opponent who cannot answer.
function weighKicking(situation: Situation): Option<ActionName> {
  const { opponent, capabilities, tiredness } = situation;
  const { judgement, aggression } = capabilities;
  // Either the sense to see it or the appetite for it will do.
  const appetite = Math.max(judgement, limitToShare(aggression / 10));
  return weighOption("kick", [
    ["Hits hard", 14],
    ["Finishes them off before they get away", (opponent?.weariness ?? 0) * 70 * judgement],
    ["Sees they are stunned", opponent?.isStunned && opponent.isInSight ? 90 * appetite : 0],
    ["Aggression", capabilities.eagerness * 3],
    ["Opponent is wide open", (opponent?.opening ?? 0) * 60],
    ["No time for a kick", situation.hasTimeToKick ? 0 : -50 * capabilities.judgement],
    ["Costs too much energy", -tiredness * 40 * capabilities.judgement],
  ]);
}

function weighApproaching({ capabilities, opponent }: Situation): Option<ActionName> {
  return weighOption("approach", [
    ["Closes in", 60],
    ["Aggression", -capabilities.eagerness * 2],
    ["Opponent is close already", (opponent?.gap ?? 0) < 40 ? 30 : 0],
  ]);
}

function weighCharging(situation: Situation): Option<ActionName> {
  const { capabilities, opponent, tiredness } = situation;
  const { eagerness, judgement, isRampaging } = capabilities;
  if (opponent === null) return weighOption("charge", []);
  return weighOption("charge", [
    ["Aggression", eagerness * 6 - 10],
    ["Opponent is wide open", opponent.opening * 40],
    ["Opponent is hurt", (1 - opponent.staminaShare) * 25],
    ["Gets there before they turn round", isEasyTarget(opponent) ? 200 * judgement : 0],
    ["Joins in while they are busy", canGangUp(situation) ? 100 * judgement : 0],
    ["Too tired to run", -tiredness * (10 + 60 * judgement)],
    ["On a rampage", isRampaging ? 200 : 0],
  ]);
}

function weighGuarding({ incomingAttack, capabilities }: Situation): Option<ActionName> {
  return weighOption("guard", [
    ["Holds their ground", 45],
    ["Attack is coming", incomingAttack ? 50 * capabilities.judgement : 0],
  ]);
}

// A brief guard on the way out does not end the plan to get away.
function weighGuardingOnTheWay({ incomingAttack, capabilities }: Situation): Option<ActionName> {
  return weighOption("guard", [
    ["Attack is coming", incomingAttack ? 15 + 50 * capabilities.judgement : 0],
  ]);
}

// Facing the opponent is slower, but a turned back cannot block anything.
function weighRetreatingCarefully(situation: Situation): Option<ActionName> {
  if (situation.isSafeToTurn) return weighOption("back-away", []);
  return weighOption("back-away", [
    ["Keeps their eyes on the opponent", 90 * situation.capabilities.judgement],
  ]);
}

// Somebody with poor judgement drifts into the open without a thought for who is around.
function weighWandering({ capabilities, opponentsLeft }: Situation): Option<ActionName> {
  if (opponentsLeft < 2) return weighOption("wander", []);
  return weighOption("wander", [["Does not see the danger", 80 - 180 * capabilities.judgement]]);
}

function weighBackingAway(situation: Situation): Option<ActionName> {
  const { opponent, danger, isTrapped, crowdedByEdge, hurt, capabilities } = situation;
  if (opponent === null || isTrapped || opponent.gap > 110) return weighOption("back-away", []);
  return weighOption("back-away", [
    ["Keeps their distance", 10 + danger * 30],
    ["Hurt", hurt * 20],
    ["Aggression", -capabilities.eagerness * 4],
    ["Back to the edge", -crowdedByEdge * 40 * capabilities.judgement],
  ]);
}

function weighResting({ energy }: FightingFighter, situation: Situation): Option<ActionName> {
  if (energy >= maximumEnergy && situation.hurt === 0) return weighOption("rest", []);
  const { judgement } = situation.capabilities;
  return weighOption("rest", [
    ["Catches their breath", 60],
    ["Has their back to danger", situation.isBackToDanger ? -130 * judgement : 0],
    ["Unsure who is behind", -situation.riskFromBehind * 60 * judgement],
  ]);
}

// Kneeling down is dangerous enough without being unable to see who is coming.
function weighTurningRound({ isBackToDanger, capabilities }: Situation): Option<ActionName> {
  return weighOption("turn-round", [
    ["Wants to see them coming", isBackToDanger ? 200 * capabilities.judgement : 0],
  ]);
}

function weighFindingRoomToRest(situation: Situation): Option<ActionName> {
  const { dangerToRest, isTrapped, capabilities, opponents } = situation;
  if (isTrapped || opponents.length === 0) return weighOption("find-better-position", []);
  return weighOption("find-better-position", [
    ["Too close to rest here", dangerToRest * 130 * capabilities.judgement - 20],
  ]);
}

function weighWatching({ opponent }: Situation): Option<ActionName> {
  return weighOption("watch", [["Bides their time", opponent === null ? 20 : 60]]);
}

function weighLookingBehind(situation: Situation): Option<ActionName> {
  const { riskFromBehind, capabilities, opponents, incomingAttack, opponent } = situation;
  const { judgement, eagerness, isRampaging } = capabilities;
  const isAnybodyInSight = opponents.some(({ isInSight }) => isInSight);
  if (riskFromBehind === 0 || (isRampaging && isAnybodyInSight)) {
    return weighOption("look-behind", []);
  }
  return weighOption("look-behind", [
    ["Unsure who is behind", riskFromBehind ** 1.5 * (4 + 170 * judgement)],
    ["Aggression", -eagerness * 4],
    ["Nobody in sight", isAnybodyInSight ? 0 : 60],
    ["Attack is coming", incomingAttack ? -40 : 0],
    ["Opponent within reach", opponent?.isInReach ? -15 : 0],
  ]);
}
