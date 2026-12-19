import type { GameBeingCreated } from "@/shared-types/communications/lobby-state";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { createGame, type Game, type SendGameView } from "@/server/game/game";

export type ActiveGames = {
  startGame(game: GameBeingCreated, sendGameView: SendGameView): Promise<void>;
  setReady(playerId: string, isReady: boolean): void;
  stopGame(playerId: string): void;
  findGameView(playerId: string): PlayerGameView | undefined;
};

// Tracks which games are running, and passes each player's requests to the game they are in.
export function createActiveGames(): ActiveGames {
  const activeGames = new Set<Game>();

  function findActiveGame(playerId: string): Game | undefined {
    return [...activeGames].find((game) => game.hasPlayer(playerId));
  }

  // Resolves when the game is over.
  async function startGame(
    { creator, players }: GameBeingCreated,
    sendGameView: SendGameView,
  ): Promise<void> {
    const game = createGame(creator.id, players, sendGameView);
    activeGames.add(game);
    await game.runUntilGameOver();
    activeGames.delete(game);
  }

  function setReady(playerId: string, isReady: boolean): void {
    findActiveGame(playerId)?.setReady(playerId, isReady);
  }

  function stopGame(playerId: string): void {
    findActiveGame(playerId)?.stop(playerId);
  }

  function findGameView(playerId: string): PlayerGameView | undefined {
    return findActiveGame(playerId)?.readGameView(playerId);
  }

  return { startGame, setReady, stopGame, findGameView };
}
