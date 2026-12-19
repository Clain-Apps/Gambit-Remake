import type { RealtimeConnectionHandler } from "@app-framework/realtime/server";
import type { GameClientEvents, GameServerEvents } from "@/shared-types/communications/game-events";
import type {
  LobbyClientEvents,
  LobbyServerEvents,
} from "@/shared-types/communications/lobby-events";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { ActiveGames } from "./active-games";
import { readChatMessage, readGameId, readPlayer, readReadyFlag } from "./incoming-payloads";
import type { LobbyHost } from "./lobby-host";

export function createPlayerConnectionHandler(
  lobbyHost: LobbyHost,
  activeGames: ActiveGames,
): RealtimeConnectionHandler<
  LobbyClientEvents & GameClientEvents,
  LobbyServerEvents & GameServerEvents
> {
  return function handlePlayerConnection(socket, server) {
    const player = readPlayer(socket.handshake.auth);
    if (player === undefined) {
      socket.disconnect(true);
      return;
    }

    function broadcastLobbyState(): void {
      server.emit("lobbyStateUpdated", lobbyHost.readLobbyState());
    }

    function sendGameView(playerId: string, gameView: PlayerGameView): void {
      server.to(playerRoom(playerId)).emit("gameViewUpdated", gameView);
    }

    // Each player has a room, so a game reaches them again after they reconnect.
    void socket.join(playerRoom(player.id));
    lobbyHost.connectPlayer(player);
    broadcastLobbyState();
    const currentGameView = activeGames.findGameView(player.id);
    if (currentGameView !== undefined) socket.emit("gameViewUpdated", currentGameView);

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
      void activeGames.startGame(game, sendGameView);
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
