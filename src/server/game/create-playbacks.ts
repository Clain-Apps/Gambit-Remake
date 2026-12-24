import type { FightPlayback } from "@/shared-types/game/player-game-view";
import type {
  FinalTournamentView,
  VictoryAttemptPlayback,
} from "@/shared-types/game/win-conditions";
import { isGamePaused, readGameTime } from "./game-clock";
import type { FightOnShow, GameState } from "./game-state";

// What everybody watches together, with how far along it is.

export function createFightPlayback(
  gameState: GameState,
  { recording, startsAt }: FightOnShow,
): FightPlayback {
  return {
    recording,
    millisecondsSinceStart: readGameTime(gameState) - startsAt,
    isPaused: isGamePaused(gameState),
  };
}

export function createVictoryAttemptPlayback(gameState: GameState): VictoryAttemptPlayback | null {
  const { victoryAttemptOnShow } = gameState;
  if (victoryAttemptOnShow === null) return null;
  const { attempt, startedAt } = victoryAttemptOnShow;
  return {
    ...attempt,
    millisecondsSinceStart: readGameTime(gameState) - startedAt,
    isPaused: isGamePaused(gameState),
  };
}

export function createFinalTournamentView(gameState: GameState): FinalTournamentView | null {
  const { finalTournament } = gameState;
  if (finalTournament === null) return null;
  const { host, moment, momentStartedAt, matches, currentMatchIndex, fight } = finalTournament;
  return {
    host,
    moment,
    millisecondsSinceMomentStarted: readGameTime(gameState) - momentStartedAt,
    isPaused: isGamePaused(gameState),
    matches,
    currentMatchIndex,
    fight: fight && createFightPlayback(gameState, fight),
  };
}
