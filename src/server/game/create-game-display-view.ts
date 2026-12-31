import type {
  DisplayedJobSeeker,
  GameDisplayView,
  GameStageView,
  ManagerOptionsBoard,
} from "@/shared-types/game/game-display-view";
import { createGameResults } from "./create-game-results";
import {
  createCourtCasePlayback,
  createFightPlayback,
  createFinalTournamentView,
  createVictoryAttemptPlayback,
} from "./create-playbacks";
import { createGamePause } from "./disconnected-players";
import type { GameState } from "./game-state";
import { identifyManager } from "./identify-manager";
import { describeRankedFighter, identifyFighter } from "./identify-people";

// What the shared screen shows. The whole room sees it, so it never holds anything that belongs to one
// player until the game is over: no bets, orders, money, evidence or research. Fields are listed one by one for that reason.
export function createGameDisplayView(gameState: GameState): GameDisplayView {
  return { ...createStageView(gameState), pause: createGamePause(gameState) };
}

function createStageView(gameState: GameState): GameStageView {
  const { weekNumber, weekStage, pastFights } = gameState;
  switch (weekStage) {
    case "manager-options":
      return { weekNumber, weekStage, board: createManagerOptionsBoard(gameState) };
    case "victory-attempt":
      return { weekNumber, weekStage, victoryAttempt: createVictoryAttemptPlayback(gameState) };
    case "court-case":
      return { weekNumber, weekStage, courtCase: createCourtCasePlayback(gameState) };
    case "final-tournament":
      return { weekNumber, weekStage, finalTournament: createFinalTournamentView(gameState) };
    case "pre-fight-news":
      return { weekNumber, weekStage, newspaper: gameState.newspaperOnShow };
    case "fight-day":
      return {
        weekNumber,
        weekStage,
        fight: gameState.fight && createFightPlayback(gameState, gameState.fight),
        fighters: gameState.weekFighters.map(identifyFighter),
        managers: gameState.managers.map(identifyManager),
        isDecided: pastFights.at(-1)?.weekNumber === weekNumber,
      };
    case "game-over":
      return {
        weekNumber,
        weekStage,
        victory: gameState.victory,
        results: createGameResults(gameState),
      };
    default:
      return { weekNumber, weekStage };
  }
}

function createManagerOptionsBoard(gameState: GameState): ManagerOptionsBoard {
  return {
    nextFight: gameState.weekFighters.map(describeRankedFighter),
    jobSeekers: gameState.jobSeekers.map((jobSeeker): DisplayedJobSeeker => ({
      id: jobSeeker.id,
      portrait: jobSeeker.portrait,
      role: jobSeeker.kind === "professional" ? jobSeeker.profession : "Fighter",
    })),
    managers: gameState.managers.map((manager) => ({
      ...identifyManager(manager),
      isReady: manager.isReady,
    })),
    secondsRemaining: gameState.managerOptionsSecondsRemaining,
  };
}
