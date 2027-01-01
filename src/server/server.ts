import { randomUUID } from "node:crypto";
import { getRealtimeServer, handleRealtimeConnections } from "@app-framework/realtime/server";
import type { MessagesToClient, MessagesToServer } from "@/shared-types/communications/messages";
import { answerServerTime } from "./client-communications/answer-server-time";
import type { ClientSockets } from "./client-communications/client-socket";
import { fingerprintBrowserKey } from "./client-communications/fingerprint-browser-key";
import { createActiveGames } from "./game/active-games";
import {
  bringPlayersIntoGame,
  handleGameMessages,
  sendGameView,
} from "./game/handle-game-messages";
import { handleDisplayMessages, sendGameDisplayView } from "./game-display/handle-display-messages";
import { handleLabMessages } from "./manager-options-lab/handle-lab-messages";
import { handleLobbyMessages } from "./matchmaking-lobby/handle-lobby-messages";
import { createMatchmakingLobby } from "./matchmaking-lobby/matchmaking-lobby";
import { createDatabasePlayerRecords } from "./player-accounts/database-player-records";
import { handleAccountMessages } from "./player-accounts/handle-account-messages";
import { createPlayerRemembering, identifyPlayer } from "./player-accounts/identify-player";

// The starting point of the back end. It creates the two parts of the app, the matchmaking lobby and
// the games, and connects each client to both.
export function startServer(): void {
  const serverStartId = randomUUID();
  const matchmakingLobby = createMatchmakingLobby();
  const playerRecords = createDatabasePlayerRecords();
  const activeGames = createActiveGames({
    bringPlayersIntoGame: (players) => bringPlayersIntoGame(readClientSockets(), players),
    sendGameView: (playerId, gameView) => sendGameView(readClientSockets(), playerId, gameView),
    sendGameDisplayView: (gameId, gameDisplayView) =>
      sendGameDisplayView(readClientSockets(), gameId, gameDisplayView),
    announceGamesBeingPlayed: (games) => {
      readClientSockets().emit("gamesBeingPlayedUpdated", games);
    },
    readIsOnGameDisplay: matchmakingLobby.isGameOnDisplay,
  });

  handleRealtimeConnections<MessagesToServer, MessagesToClient>((socket, clientSockets) => {
    answerServerTime(socket);

    // A display is not a client: it never gets as far as the messages that players can send.
    if (socket.handshake.auth.isGameDisplay === true) {
      socket.emit("serverIdentified", serverStartId);
      handleDisplayMessages(socket, clientSockets, matchmakingLobby, activeGames);
      return;
    }

    // Nor is the lab, which only ever plays with itself.
    if (socket.handshake.auth.isManagerOptionsLab === true) {
      socket.emit("serverIdentified", serverStartId);
      handleLabMessages(socket);
      return;
    }

    const keyFingerprint = fingerprintBrowserKey(socket.handshake.auth);
    if (keyFingerprint === undefined) {
      socket.disconnect(true);
      return;
    }

    const isIdentified = identifyPlayer(playerRecords, keyFingerprint).then(
      ({ playerId, profileStatus }) => {
        if (!socket.connected) return;

        // All of a client's connections share a room named after them, so a message to that room
        // reaches every tab they have open, and reaches them again after they reconnect.
        void socket.join(playerId);

        // Before anything else, so a tab left open across an update refreshes before it shows new
        // state.
        socket.emit("serverIdentified", serverStartId);
        socket.emit("profileStatusUpdated", profileStatus);

        // The game goes first, so a client returning to their game is not shown the lobby on the way.
        handleGameMessages(socket, clientSockets, playerId, activeGames);
        if (playerRecords !== undefined) {
          handleAccountMessages(socket, clientSockets, playerId, keyFingerprint, playerRecords);
        }
        handleLobbyMessages(
          socket,
          clientSockets,
          playerId,
          matchmakingLobby,
          activeGames,
          createPlayerRemembering(playerRecords, keyFingerprint, socket.handshake),
        );
      },
    );
    // Whatever the client sends before then waits, rather than finding nothing listening for it.
    socket.use((_message, next) => void isIdentified.then(() => next()));
  });
}

function readClientSockets(): ClientSockets {
  return getRealtimeServer<MessagesToServer, MessagesToClient>();
}
