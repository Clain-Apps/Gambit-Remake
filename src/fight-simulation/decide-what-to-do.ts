import { chooseAction } from "./choose-action";
import { chooseIntention } from "./choose-intention";
import type { LoggedDecision } from "./decision-log";
import { listStandingFighters, type FightingFighter, type FightState } from "./fight-state";
import { startAction } from "./perform-action";
import { readSituation, type Situation } from "./read-situation";
import type { Chance } from "./seeded-chance";

// Everybody who is free decides from the same picture, before anybody acts on it.
export function decideWhatToDo(state: FightState, keepsDecisions: boolean): LoggedDecision[] {
  const { now, chance } = state;
  const standingFighters = listStandingFighters(state);
  if (standingFighters.length < 2) return [];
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
    startAction(fighter, actionChoice.chosen, situation.retreatDirection, now);
    if (!keepsDecisions) return [];
    return [
      {
        at: now,
        fighterId: fighter.id,
        intention: fighter.plan.intention,
        intentionChoice,
        action: actionChoice.chosen,
        actionChoice,
        situation: describeSituation(situation, state),
      },
    ];
  });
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
      return danger > 0.75 || (opponent?.opening ?? 0) > 0.6;
    case "reposition":
      return isTrapped || danger < 0.1;
    case "escape":
      return isTrapped || danger < 0.15;
    case "recover":
      return recoverySafety < 0.25 || recoveryNeed < 0.15;
  }
}

function describeSituation(situation: Situation, state: FightState): LoggedDecision["situation"] {
  function readName(fighterId: string): string {
    return state.fighters.find(({ id }) => id === fighterId)?.name ?? "";
  }

  const { opponent, opponents, danger, surrounded, isTrapped } = situation;
  return {
    opponentName: opponent && readName(opponent.id),
    knownOpponents: opponents.map(({ id, isBehind, gap, seenAt }) => ({
      name: readName(id),
      isBehind,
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
