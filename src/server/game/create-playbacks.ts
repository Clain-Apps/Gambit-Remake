import type { FightPlayback } from "@/shared-types/game/player-game-view";
import type {
  FinalTournamentView,
  VictoryAttemptPlayback,
} from "@/shared-types/game/win-conditions";
import type { FightOnShow, GameState } from "./game-state";

// What everybody watches together, with how far along it is.

export function createFightPlayback({ recording, startsAt }: FightOnShow): FightPlayback {
  return { recording, millisecondsSinceStart: Date.now() - startsAt };
}

export function createVictoryAttemptPlayback({
  victoryAttemptOnShow,
}: GameState): VictoryAttemptPlayback | null {
  if (victoryAttemptOnShow === null) return null;
  const { attempt, startedAt } = victoryAttemptOnShow;
  return { ...attempt, millisecondsSinceStart: Date.now() - startedAt };
}

export function createFinalTournamentView({
  finalTournament,
}: GameState): FinalTournamentView | null {
  if (finalTournament === null) return null;
  const { host, moment, momentStartedAt, matches, currentMatchIndex, fight } = finalTournament;
  return {
    host,
    moment,
    millisecondsSinceMomentStarted: Date.now() - momentStartedAt,
    matches,
    currentMatchIndex,
    fight: fight && createFightPlayback(fight),
  };
}
