import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { createGameResults } from "./create-game-results";
import { createManagerOffice } from "./create-manager-office";
import {
  createCourtCasePlayback,
  createFightPlayback,
  createFinalTournamentView,
  createVictoryAttemptPlayback,
} from "./create-playbacks";
import { createGamePause } from "./disconnected-players";
import type { GameState } from "./game-state";
import { describeRankedFighter } from "./identify-people";

// Fields are listed one by one so that new game state stays hidden until it is added here. Never send
// a fighter, manager or order from the game state whole: they hold secrets.
export function createPlayerGameView(
  gameState: GameState,
  playerId: string,
  isOnGameDisplay = false,
): PlayerGameView {
  const { managers, weekStage } = gameState;
  return {
    playerId,
    gameMode: gameState.gameMode,
    isOnGameDisplay,
    pause: createGamePause(gameState),
    players: managers.map(({ id, name, portrait, hasArrived, isReady, hasGivenUp }) => ({
      id,
      name,
      portrait,
      hasArrived,
      isReady,
      hasGivenUp,
    })),
    pastFights: gameState.pastFights,
    weekNumber: gameState.weekNumber,
    weekStage,
    weekFighters: gameState.weekFighters.map(describeRankedFighter),
    upcomingFights: gameState.upcomingFights.map(({ weekNumber, fighters }) => ({
      weekNumber,
      fighters: fighters.map(describeRankedFighter),
    })),
    managerOptionsSecondsRemaining: gameState.managerOptionsSecondsRemaining,
    announcedVictoryAttempts: gameState.announcedVictoryAttempts,
    victoryAttempt:
      weekStage === "victory-attempt" ? createVictoryAttemptPlayback(gameState) : null,
    courtCase: weekStage === "court-case" ? createCourtCasePlayback(gameState) : null,
    finalTournament: weekStage === "final-tournament" ? createFinalTournamentView(gameState) : null,
    newspaper: weekStage === "pre-fight-news" ? gameState.newspaperOnShow : null,
    fight:
      weekStage === "fight-day" && gameState.fight !== null
        ? createFightPlayback(gameState, gameState.fight)
        : null,
    // Rivals see who you backed and how heavily, but only once bets are closed.
    revealedBets:
      weekStage === "fight-day"
        ? managers.flatMap(({ id, bet }) => (bet === null ? [] : [{ playerId: id, ...bet }]))
        : [],
    victory: gameState.victory,
    results: weekStage === "game-over" ? createGameResults(gameState) : null,
    office: createManagerOffice(gameState, playerId),
  };
}
