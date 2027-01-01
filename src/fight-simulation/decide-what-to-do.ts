import { chooseAction, type ActionName } from "./choose-action";
import { chooseHeadingToBetterPosition, readHeadingToTheMiddle } from "./choose-direction";
import { chooseIntention } from "./choose-intention";
import type { LoggedDecision } from "./decision-log";
import { listStandingFighters, type FightingFighter, type FightState } from "./fight-state";
import { listRememberedOpponents } from "./fighter-awareness";
import { happensSkillfully, readCapabilities, varyTiming } from "./fighter-capabilities";
import { measureGap } from "./fighter-reach";
import { createIdleActivity, startAction } from "./perform-action";
import { readSituation, type Situation } from "./read-situation";
import type { Chance } from "./seeded-chance";

// Everybody who is free decides from the same picture, before anybody acts on it.
export function decideWhatToDo(state: FightState, keepsDecisions: boolean): LoggedDecision[] {
  const { now, chance } = state;
  const standingFighters = listStandingFighters(state);
  if (standingFighters.length < 2) return [];
  for (const fighter of standingFighters) getUpIfThreatened(fighter, now);
  const decidingFighters = standingFighters
    .filter(({ activity }) => activity.name === "deciding")
    .map((fighter) => ({
      fighter,
      situation: readSituation(fighter, standingFighters.length - 1, now),
    }));

  return decidingFighters.flatMap(({ fighter, situation }) => {
    const intentionChoice = reconsiderPlan(fighter, situation, now, chance);
    fighter.plan.opponentId = situation.opponent?.id ?? null;
    const actionChoice = chooseAction(fighter, situation, fighter.plan.intention, chance);
    const action = actionChoice.chosen;
    const isAttack = action === "punch" || action === "kick";
    startAction(
      fighter,
      action,
      chooseHeading(fighter, action, situation),
      now,
      varyTiming(chance),
      isAttack && happensSkillfully(fighter, now, chance),
    );
    if (!keepsDecisions) return [];
    return [
      {
        at: now,
        fighterId: fighter.id,
        intention: fighter.plan.intention,
        intentionChoice,
        action,
        actionChoice,
        situation: describeSituation(situation, state),
      },
    ];
  });
}

// A clever fighter who sees somebody coming breaks off their rest, and gains nothing from it. Good
// judgement notices from further away, and poor judgement not at all.
function getUpIfThreatened(fighter: FightingFighter, now: number): void {
  if (fighter.activity.name !== "recover") return;
  const noticingDistance = 130 * readCapabilities(fighter, now).judgement - 30;
  const isThreatened = listRememberedOpponents(fighter).some(
    (opponent) =>
      opponent.isInSight &&
      opponent.targetId === fighter.id &&
      opponent.busyUntil <= now &&
      measureGap(fighter, opponent) < noticingDistance,
  );
  if (!isThreatened) return;
  fighter.activity = createIdleActivity();
  fighter.plan.reconsiderAt = now;
}

function chooseHeading(
  fighter: FightingFighter,
  action: ActionName,
  { opponents, retreatDirection }: Situation,
): number {
  const positions = opponents.map(({ position }) => position);
  if (action === "find-better-position") return chooseHeadingToBetterPosition(fighter, positions);
  if (action === "wander") return readHeadingToTheMiddle(fighter.position, positions);
  return retreatDirection.heading;
}

function reconsiderPlan(
  fighter: FightingFighter,
  situation: Situation,
  now: number,
  chance: Chance,
): LoggedDecision["intentionChoice"] {
  if (now < fighter.plan.reconsiderAt && !hasPictureChanged(fighter, situation)) return null;
  const { plan, choice } = chooseIntention(fighter, situation, now, chance);
  fighter.plan = plan;
  return choice;
}

// Something important enough to think again before the plan runs out.
function hasPictureChanged({ plan }: FightingFighter, situation: Situation): boolean {
  const { opponent, isTrapped, danger, surrounded, recoverySafety, recoveryNeed } = situation;
  switch (plan.intention) {
    case "engage":
      return opponent === null || surrounded > 0.45;
    case "defend":
      return opponent === null || opponent.gap > 90 || opponent.opening > 0.4;
    case "observe":
      return danger > 0.6 || (opponent?.opening ?? 0) > 0.4;
    case "reposition":
      return isTrapped || situation.standingBetween === 0;
    case "escape":
      return isTrapped || danger < 0.15;
    case "recover":
      return recoverySafety < 0.25 || recoveryNeed < 0.05;
  }
}

function describeSituation(situation: Situation, state: FightState): LoggedDecision["situation"] {
  function readName(fighterId: string): string {
    return state.fighters.find(({ id }) => id === fighterId)?.name ?? "";
  }

  const { opponent, opponents, danger, surrounded, isTrapped } = situation;
  return {
    opponentName: opponent && readName(opponent.id),
    mainThreatName: situation.mainThreat && readName(situation.mainThreat.id),
    knownOpponents: opponents.map(({ id, isBehind, isUnaware, gap, seenAt }) => ({
      name: readName(id),
      isBehind,
      isUnaware,
      gap,
      seenSecondsAgo: (state.now - seenAt) / 1000,
    })),
    unaccountedFor: listStandingFighters(state).length - 1 - opponents.length,
    danger,
    surrounded,
    isTrapped,
    riskFromBehind: situation.riskFromBehind,
    recoveryNeed: situation.recoveryNeed,
    recoverySafety: situation.recoverySafety,
  };
}
