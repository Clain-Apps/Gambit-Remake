import type { RealtimeConnectionHandler } from "@app-framework/realtime/server";
import type {
  LobbyClientEvents,
  LobbyServerEvents,
} from "@/shared-types/communications/lobby-events";
import type { LobbyHost } from "./lobby-host";
import { readChatMessage, readGameId, readLobbyPlayer } from "./lobby-payloads";

export function createLobbyConnectionHandler(
  lobbyHost: LobbyHost,
): RealtimeConnectionHandler<LobbyClientEvents, LobbyServerEvents> {
  return function handleLobbyConnection(socket, server) {
    const player = readLobbyPlayer(socket.handshake.auth);
    if (player === undefined) {
      socket.disconnect(true);
      return;
    }

    function broadcastLobbyState(): void {
      server.emit("lobbyStateUpdated", lobbyHost.readLobbyState());
    }

    lobbyHost.connectPlayer(player);
    broadcastLobbyState();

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
