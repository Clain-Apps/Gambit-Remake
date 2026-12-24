import type { FighterIdentity } from "@/shared-types/game/fighter";
import type { FightPlayback, PlayerGameView } from "@/shared-types/game/player-game-view";
import type { FinalTournamentView } from "@/shared-types/game/win-conditions";
import { createManagerOffice } from "./create-manager-office";
import { gameSettings } from "./game-settings";
import type { FightOnShow, GameState } from "./game-state";

// Fields are listed one by one so that new game state stays hidden until it is added here. Never send
// a fighter, manager or order from the game state whole: they hold secrets.
export function createPlayerGameView(gameState: GameState, playerId: string): PlayerGameView {
  const { managers, weekStage } = gameState;
  return {
    playerId,
    isHost: gameState.hostId === playerId,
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
    maximumWeekNumber: gameSettings.maximumWeekNumber,
    weekStage,
    weekFighters: gameState.weekFighters.map(identifyFighter),
    managerOptionsSecondsRemaining: gameState.managerOptionsSecondsRemaining,
    victoryAttempt:
      weekStage === "victory-attempt" && gameState.victoryAttemptOnShow !== null
        ? {
            ...gameState.victoryAttemptOnShow.attempt,
            millisecondsSinceStart: Date.now() - gameState.victoryAttemptOnShow.startedAt,
          }
        : null,
    finalTournament: weekStage === "final-tournament" ? createFinalTournamentView(gameState) : null,
    // Some news is known before it is published, such as a lawsuit that was just filed.
    preFightNews: weekStage === "pre-fight-news" ? gameState.preFightNews : [],
    fight:
      weekStage === "fight-day" && gameState.fight !== null
        ? createFightPlayback(gameState.fight)
        : null,
    // Rivals see who you backed and how heavily, but only once bets are closed.
    revealedBets:
      weekStage === "fight-day"
        ? managers.flatMap(({ id, bet }) => (bet === null ? [] : [{ playerId: id, ...bet }]))
        : [],
    victory: gameState.victory,
    office: createManagerOffice(gameState, playerId),
  };
}

function createFightPlayback({ recording, startsAt }: FightOnShow): FightPlayback {
  return { recording, millisecondsSinceStart: Date.now() - startsAt };
}

function createFinalTournamentView({ finalTournament }: GameState): FinalTournamentView | null {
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

export function identifyFighter({ id, name, portrait }: FighterIdentity): FighterIdentity {
  return { id, name, portrait };
}
