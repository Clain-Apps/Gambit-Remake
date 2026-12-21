import type { CommandAnswer, ManagerCommand } from "@/shared-types/game/manager-command";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { Player } from "@/shared-types/player";
import { createGame, type Game, type SendGameView } from "./game";

export type ActiveGames = {
  startGame(hostId: string, players: Player[]): Promise<void>;
  arrive(playerId: string): void;
  setReady(playerId: string, isReady: boolean, weekNumber: number): void;
  carryOutCommand(playerId: string, command: ManagerCommand): CommandAnswer;
  stopGame(playerId: string): void;
  findGameView(playerId: string): PlayerGameView | undefined;
};

// The entry to the games: code outside server/game starts and reaches a game only through this.
// It tracks which games are running, and passes each player's requests to the game they are in.
export function createActiveGames(sendGameView: SendGameView): ActiveGames {
  const activeGames = new Set<Game>();

  function findActiveGame(playerId: string): Game | undefined {
    return [...activeGames].find((game) => game.hasPlayer(playerId));
  }

  // Resolves when the game is over.
  async function startGame(hostId: string, players: Player[]): Promise<void> {
    const game = createGame(hostId, players, sendGameView);
    activeGames.add(game);
    await game.runUntilGameOver();
    activeGames.delete(game);
  }

  function arrive(playerId: string): void {
    findActiveGame(playerId)?.arrive(playerId);
  }

  function setReady(playerId: string, isReady: boolean, weekNumber: number): void {
    findActiveGame(playerId)?.setReady(playerId, isReady, weekNumber);
  }

  function carryOutCommand(playerId: string, command: ManagerCommand): CommandAnswer {
    return (
      findActiveGame(playerId)?.carryOutCommand(playerId, command) ?? {
        isAccepted: false,
        reason: "You are not in a game.",
      }
    );
  }

  function stopGame(playerId: string): void {
    findActiveGame(playerId)?.stop(playerId);
  }

  function findGameView(playerId: string): PlayerGameView | undefined {
    return findActiveGame(playerId)?.readGameView(playerId);
  }

  return { startGame, arrive, setReady, carryOutCommand, stopGame, findGameView };
}
