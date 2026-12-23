import type { ActionName } from "./choose-action";
import type { Intention } from "./fight-state";
import type { WeightedChoice } from "./weighted-choice";

// Why a fighter did what they did, for looking into strange behaviour. Kept only when asked for.
export type LoggedDecision = {
  at: number;
  fighterId: string;
  intention: Intention;
  // Null when the fighter was sticking to an earlier plan.
  intentionChoice: WeightedChoice<Intention> | null;
  action: ActionName;
  actionChoice: WeightedChoice<ActionName>;
  situation: {
    opponentName: string | null;
    mainThreatName: string | null;
    // Names, with where the fighter believes they are and how long ago they saw them.
    knownOpponents: {
      name: string;
      isBehind: boolean;
      isUnaware: boolean;
      gap: number;
      seenSecondsAgo: number;
    }[];
    unaccountedFor: number;
    danger: number;
    surrounded: number;
    isTrapped: boolean;
    riskFromBehind: number;
    recoveryNeed: number;
    recoverySafety: number;
  };
};
