import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { GameState } from "./game-state";

// Fields are listed one by one so that new game state stays hidden until it is added here.
// The people inside these lists are sent whole, so give them a visible shape before adding secrets.
export function createPlayerGameView(gameState: GameState, playerId: string): PlayerGameView {
  return {
    isHost: gameState.hostId === playerId,
    players: gameState.players,
    fighters: gameState.fighters,
    employees: gameState.employees,
    pastFights: gameState.pastFights,
    weekNumber: gameState.weekNumber,
    weekStage: gameState.weekStage,
    weekFighters: gameState.weekFighters,
    managerOptionsSecondsRemaining: gameState.managerOptionsSecondsRemaining,
    preFightNews: gameState.preFightNews,
  };
}
