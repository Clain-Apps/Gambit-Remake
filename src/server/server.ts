import { randomUUID } from "node:crypto";
import { getRealtimeServer, handleRealtimeConnections } from "@app-framework/realtime/server";
import type { MessagesToClient, MessagesToServer } from "@/shared-types/communications/messages";
import { identifyClient } from "./client-communications/identify-client";
import { createActiveGames } from "./game/active-games";
import { handleGameMessages } from "./game/handle-game-messages";
import { handleLobbyMessages } from "./matchmaking-lobby/handle-lobby-messages";
import { createMatchmakingLobby } from "./matchmaking-lobby/matchmaking-lobby";

// The starting point of the back end. It creates the two parts of the app, the matchmaking lobby and
// the games, and connects each client to both.
export function startServer(): void {
  const serverStartId = randomUUID();
  const matchmakingLobby = createMatchmakingLobby();
  const activeGames = createActiveGames((playerId, gameView) => {
    getRealtimeServer<MessagesToServer, MessagesToClient>()
      .to(playerId)
      .emit("gameViewUpdated", gameView);
  });

  handleRealtimeConnections<MessagesToServer, MessagesToClient>((socket, clientSockets) => {
    const clientId = identifyClient(socket.handshake.auth);
    if (clientId === undefined) {
      socket.disconnect(true);
      return;
    }

    // All of a client's connections share a room named after them, so a message to that room
    // reaches every tab they have open, and reaches them again after they reconnect.
    void socket.join(clientId);

    // Before anything else, so a tab left open across an update refreshes before it shows new state.
    socket.emit("serverIdentified", serverStartId);

    // The game goes first, so a client returning to their game is not shown the lobby on the way.
    handleGameMessages(socket, clientId, activeGames);
    handleLobbyMessages(socket, clientSockets, clientId, matchmakingLobby, activeGames);
  });
}
