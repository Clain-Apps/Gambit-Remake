import type { CommandAnswer, ManagerCommand } from "@/shared-types/game/manager-command";
import type { GameBeingPlayed } from "@/shared-types/game-display/display-messages";
import type { GameDisplayView } from "@/shared-types/game/game-display-view";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { Player } from "@/shared-types/player";
import { createGame, type Game, type SendGameView } from "./game";

export type ActiveGames = {
  startGame(gameId: string, hostId: string, players: Player[]): Promise<void>;
  listGames(): GameBeingPlayed[];
  arrive(playerId: string): void;
  setReady(playerId: string, isReady: boolean, weekNumber: number): void;
  carryOutCommand(playerId: string, command: ManagerCommand): CommandAnswer;
  disconnect(playerId: string): void;
  reconnect(playerId: string): void;
  voteToDrop(voterId: string, playerId: string, isInFavour: boolean): void;
  findGameView(playerId: string): PlayerGameView | undefined;
  findGameDisplayView(gameId: string): GameDisplayView | undefined;
  // For when a display has joined or left it.
  announceGameState(gameId: string): void;
};

// The entry to the games: code outside server/game starts and reaches a game only through this.
// It tracks which games are running, and passes each player's requests to the game they are in.
export function createActiveGames(
  sendGameView: SendGameView,
  sendGameDisplayView: (gameId: string, gameDisplayView: GameDisplayView) => void,
  readIsOnGameDisplay: (gameId: string) => boolean,
): ActiveGames {
  const activeGames = new Map<string, Game>();

  function findActiveGame(playerId: string): Game | undefined {
    return [...activeGames.values()].find((game) => game.hasPlayer(playerId));
  }

  // Resolves when the game is over.
  async function startGame(gameId: string, hostId: string, players: Player[]): Promise<void> {
    const game = createGame(
      hostId,
      players,
      sendGameView,
      (gameDisplayView) => sendGameDisplayView(gameId, gameDisplayView),
      () => readIsOnGameDisplay(gameId),
    );
    activeGames.set(gameId, game);
    await game.runUntilGameOver();
    activeGames.delete(gameId);
  }

  function listGames(): GameBeingPlayed[] {
    return [...activeGames].map(([id, game]) => ({ id, ...game.readRoster() }));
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

  function disconnect(playerId: string): void {
    findActiveGame(playerId)?.disconnect(playerId);
  }

  function reconnect(playerId: string): void {
    findActiveGame(playerId)?.reconnect(playerId);
  }

  function voteToDrop(voterId: string, playerId: string, isInFavour: boolean): void {
    findActiveGame(voterId)?.voteToDrop(voterId, playerId, isInFavour);
  }

  function findGameView(playerId: string): PlayerGameView | undefined {
    return findActiveGame(playerId)?.readGameView(playerId);
  }

  function findGameDisplayView(gameId: string): GameDisplayView | undefined {
    return activeGames.get(gameId)?.readGameDisplayView();
  }

  function announceGameState(gameId: string): void {
    activeGames.get(gameId)?.announceGameState();
  }

  return {
    startGame,
    listGames,
    arrive,
    setReady,
    carryOutCommand,
    disconnect,
    reconnect,
    voteToDrop,
    findGameView,
    findGameDisplayView,
    announceGameState,
  };
}
