import type { FighterModelChoice } from "@/shared-types/game/fighter-look";
import type { GameMode } from "@/shared-types/game/game-mode";
import type { CommandAnswer, ManagerCommand } from "@/shared-types/game/manager-command";
import type { GameBeingPlayed } from "@/shared-types/game/game-messages";
import type { GameDisplayView } from "@/shared-types/game/game-display-view";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { Player } from "@/shared-types/player";
import { createGame, type Game, type SendGameView } from "./game";

// How the games reach the players and the displays.
export type GameAnnouncements = {
  // Before anything is sent to them.
  bringPlayersIntoGame(players: Player[]): void;
  sendGameView: SendGameView;
  sendGameDisplayView(gameId: string, gameDisplayView: GameDisplayView): void;
  // Whenever a game starts or ends, or a player leaves one for good.
  announceGamesBeingPlayed(games: GameBeingPlayed[]): void;
  readIsOnGameDisplay(gameId: string): boolean;
  // Played to the end, rather than abandoned.
  gameFinished(outcome: GameOutcome): void;
};

export type GameOutcome = { winnerId: string | undefined; playerIds: string[] };

export type ActiveGames = {
  startGame(
    gameId: string,
    hostId: string,
    players: Player[],
    fighterModels: FighterModelChoice,
    gameMode?: GameMode,
  ): Promise<void>;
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
export function createActiveGames({
  bringPlayersIntoGame,
  sendGameView,
  sendGameDisplayView,
  announceGamesBeingPlayed,
  readIsOnGameDisplay,
  gameFinished,
}: GameAnnouncements): ActiveGames {
  const activeGames = new Map<string, Game>();

  function findActiveGame(playerId: string): Game | undefined {
    return [...activeGames.values()].find((game) => game.hasPlayer(playerId));
  }

  // Nobody plays two games at once.
  function leaveCurrentGame(playerId: string): void {
    for (const [gameId, game] of activeGames) {
      if (!game.hasPlayer(playerId)) continue;
      game.leave(playerId);
      if (game.readRoster().players.length === 0) activeGames.delete(gameId);
    }
  }

  // Resolves when the game is over.
  async function startGame(
    gameId: string,
    hostId: string,
    players: Player[],
    fighterModels: FighterModelChoice,
    gameMode?: GameMode,
  ): Promise<void> {
    for (const { id } of players) leaveCurrentGame(id);
    const game = createGame(
      hostId,
      players,
      sendGameView,
      (gameDisplayView) => sendGameDisplayView(gameId, gameDisplayView),
      () => readIsOnGameDisplay(gameId),
      fighterModels,
      gameMode,
    );
    activeGames.set(gameId, game);
    bringPlayersIntoGame(players);
    announceGamesBeingPlayed(listGames());
    await game.runUntilGameOver();
    activeGames.delete(gameId);
    announceGamesBeingPlayed(listGames());
    const playerIds = game.readRoster().players.map(({ id }) => id);
    const ending = playerIds.length === 0 ? undefined : game.readGameView(playerIds[0]);
    if (ending?.results) gameFinished({ winnerId: ending.victory?.playerId, playerIds });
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
    // Whoever was dropped cannot rejoin any more.
    announceGamesBeingPlayed(listGames());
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
