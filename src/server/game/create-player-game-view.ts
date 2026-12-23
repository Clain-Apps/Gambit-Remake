import type { FighterIdentity } from "@/shared-types/game/fighter";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { createManagerOffice } from "./create-manager-office";
import { gameSettings } from "./game-settings";
import type { GameState } from "./game-state";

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
    // Some news is known before it is published, such as a lawsuit that was just filed.
    preFightNews: weekStage === "pre-fight-news" ? gameState.preFightNews : [],
    fight:
      weekStage === "fight-day" && gameState.fight !== null
        ? {
            recording: gameState.fight.recording,
            millisecondsSinceStart: Date.now() - gameState.fight.startsAt,
          }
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

export function identifyFighter({ id, name, portrait }: FighterIdentity): FighterIdentity {
  return { id, name, portrait };
}
