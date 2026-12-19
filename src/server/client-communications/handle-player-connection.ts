import type { RealtimeConnectionHandler } from "@app-framework/realtime/server";
import type { GameClientEvents, GameServerEvents } from "@/shared-types/communications/game-events";
import type {
  LobbyClientEvents,
  LobbyServerEvents,
} from "@/shared-types/communications/lobby-events";
import type { GameState } from "@/shared-types/game/game-state";
import type { ActiveGames } from "./active-games/active-games";
import { readChatMessage, readGameId, readLobbyPlayer, readReadyFlag } from "./lobby-payloads";
import type { LobbyHost } from "./lobby/lobby-host";

export function createPlayerConnectionHandler(
  lobbyHost: LobbyHost,
  activeGames: ActiveGames,
): RealtimeConnectionHandler<
  LobbyClientEvents & GameClientEvents,
  LobbyServerEvents & GameServerEvents
> {
  return function handlePlayerConnection(socket, server) {
    const player = readLobbyPlayer(socket.handshake.auth);
    if (player === undefined) {
      socket.disconnect(true);
      return;
    }

    function broadcastLobbyState(): void {
      server.emit("lobbyStateUpdated", lobbyHost.readLobbyState());
    }

    function broadcastGameState(gameState: GameState): void {
      const playerRooms = gameState.players.map(({ id }) => playerRoom(id));
      server.to(playerRooms).emit("gameStateUpdated", gameState);
    }

    // Each player has a room, so a game reaches them again after they reconnect.
    void socket.join(playerRoom(player.id));
    lobbyHost.connectPlayer(player);
    broadcastLobbyState();
    const currentGameState = activeGames.findGameState(player.id);
    if (currentGameState !== undefined) socket.emit("gameStateUpdated", currentGameState);

    socket.on("createGame", () => {
      lobbyHost.createGame(player.id);
      broadcastLobbyState();
    });

    socket.on("joinGame", (value) => {
      const gameId = readGameId(value);
      if (gameId === undefined) return;
      lobbyHost.joinGame(player.id, gameId);
      broadcastLobbyState();
    });

    socket.on("leaveGame", () => {
      lobbyHost.leaveGame(player.id);
      broadcastLobbyState();
    });

    socket.on("startGame", () => {
      const game = lobbyHost.startGame(player.id);
      if (game === undefined) return;
      broadcastLobbyState();
      void activeGames.startGame(game, broadcastGameState);
    });

    socket.on("setReady", (value) => {
      const isReady = readReadyFlag(value);
      if (isReady !== undefined) activeGames.setReady(player.id, isReady);
    });

    socket.on("stopGame", () => {
      activeGames.stopGame(player.id);
    });

    socket.on("sendGlobalChatMessage", (value) => {
      const message = readChatMessage(value);
      if (message === undefined) return;
      lobbyHost.addGlobalChatMessage(player.id, message);
      broadcastLobbyState();
    });

    socket.on("disconnect", () => {
      lobbyHost.disconnectPlayer(player.id);
      broadcastLobbyState();
    });
  };
}

function playerRoom(playerId: string): string {
  return `player:${playerId}`;
}
