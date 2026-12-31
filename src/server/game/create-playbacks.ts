import type { CourtCasePlayback } from "@/shared-types/game/court-case";
import type { FightPlayback } from "@/shared-types/game/player-game-view";
import type {
  FinalTournamentView,
  VictoryAttemptPlayback,
} from "@/shared-types/game/win-conditions";
import { isGamePaused, readGameTime, toServerTime } from "./game-clock";
import type { FightOnShow, GameState } from "./game-state";
import { identifyManager } from "./identify-manager";

// What everybody watches together, with how far along it is.

export function createFightPlayback(
  gameState: GameState,
  { recording, startsAt }: FightOnShow,
): FightPlayback {
  return {
    recording,
    startedAtServerTime: toServerTime(gameState, startsAt),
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
    startedAtServerTime: toServerTime(gameState, startedAt),
    millisecondsSinceStart: readGameTime(gameState) - startedAt,
    isPaused: isGamePaused(gameState),
  };
}

export function createCourtCasePlayback(gameState: GameState): CourtCasePlayback | null {
  const { courtCaseOnShow } = gameState;
  if (courtCaseOnShow === null) return null;
  const { courtCase, startedAt } = courtCaseOnShow;
  return {
    ...courtCase,
    startedAtServerTime: toServerTime(gameState, startedAt),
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
    managers: gameState.managers.map(identifyManager),
    moment,
    momentStartedAtServerTime: toServerTime(gameState, momentStartedAt),
    millisecondsSinceMomentStarted: readGameTime(gameState) - momentStartedAt,
    isPaused: isGamePaused(gameState),
    matches,
    currentMatchIndex,
    fight: fight && createFightPlayback(gameState, fight),
  };
}
