import { randomUUID } from "node:crypto";
import { getRealtimeServer, handleRealtimeConnections } from "@app-framework/realtime/server";
import type { MessagesToClient, MessagesToServer } from "@/shared-types/communications/messages";
import { textLengthLimits } from "@/shared-types/matchmaking-lobby/text-length-limits";
import { createActivePages } from "./client-communications/active-pages";
import { answerServerTime } from "./client-communications/answer-server-time";
import type { ClientSockets } from "./client-communications/client-socket";
import { fingerprintBrowserKey } from "./client-communications/fingerprint-browser-key";
import { createActiveGames } from "./game/active-games";
import {
  bringPlayersIntoGame,
  handleGameMessages,
  nameInGameRoom,
  sendGameView,
} from "./game/handle-game-messages";
import { readText } from "./client-communications/read-text";
import { handleDisplayMessages, sendGameDisplayView } from "./game-display/handle-display-messages";
import { handleLabMessages } from "./manager-options-lab/handle-lab-messages";
import { handleLobbyMessages } from "./matchmaking-lobby/handle-lobby-messages";
import { createMatchmakingLobby } from "./matchmaking-lobby/matchmaking-lobby";
import { isAdminPlayer } from "./player-accounts/admin-players";
import { createDatabasePlayerRecords } from "./player-accounts/database-player-records";
import { handleAccountMessages } from "./player-accounts/handle-account-messages";
import { areLabsOpenToAll, issueLabPass } from "./developer-labs/lab-passes";
import { identifyPlayer } from "./player-accounts/identify-player";
import { createRecentPasskeys } from "./player-accounts/recent-passkeys";
import { createPlayerAccount } from "./player-accounts/player-account";
import { createConnectedPlayers } from "./player-connections-lab/connected-players";
import { handleConnectionsLabMessages } from "./player-connections-lab/handle-connections-lab-messages";
import { createDatabaseJourneyRecords } from "./player-journey/database-journey-records";
import {
  createStepRecorder,
  handleJourneyMessages,
  keepDeletingOldVisits,
  type RecordStep,
} from "./player-journey/record-journey";

// The starting point of the back end. It creates the two parts of the app, the matchmaking lobby and
// the games, and connects each client to both.
export function startServer(): void {
  const serverStartId = randomUUID();
  const matchmakingLobby = createMatchmakingLobby();
  const activePages = createActivePages();
  const playerRecords = createDatabasePlayerRecords();
  const connectedPlayers = createConnectedPlayers();
  const recentPasskeys = createRecentPasskeys(playerRecords);
  // Shut to new players until their age can be checked: "docs/Public Release Design.md".
  const isOpenToNewPlayers = process.env.NODE_ENV !== "production";
  const journeyRecords = createDatabaseJourneyRecords();
  keepDeletingOldVisits(journeyRecords);
  // How to note a step for somebody who is connected, for what a whole game does.
  const recordStepsByPlayer = new Map<string, RecordStep>();
  const activeGames = createActiveGames({
    bringPlayersIntoGame: (players) => bringPlayersIntoGame(readClientSockets(), players),
    sendGameView: (playerId, gameView) => sendGameView(readClientSockets(), playerId, gameView),
    sendGameDisplayView: (gameId, gameDisplayView) =>
      sendGameDisplayView(readClientSockets(), gameId, gameDisplayView),
    announceGamesBeingPlayed: (games) => {
      readClientSockets().emit("gamesBeingPlayedUpdated", games);
    },
    readIsOnGameDisplay: matchmakingLobby.isGameOnDisplay,
    gameFinished: ({ winnerId, playerIds }) => {
      for (const playerId of playerIds) {
        recordStepsByPlayer.get(playerId)?.(
          "game-finished",
          playerId === winnerId ? "won" : "lost",
        );
        playerRecords
          ?.addFinishedGame(playerId, playerId === winnerId)
          .catch((error: unknown) => console.error("Could not count a game.", error));
      }
    },
  });

  handleRealtimeConnections<MessagesToServer, MessagesToClient>((socket, clientSockets) => {
    answerServerTime(socket);

    // A display is not a client: it never gets as far as the messages that players can send.
    if (socket.handshake.auth.isGameDisplay === true) {
      openToKnownBrowser(() =>
        handleDisplayMessages(socket, clientSockets, matchmakingLobby, activeGames),
      );
      return;
    }

    // Nor is the lab, which only ever plays with itself.
    if (socket.handshake.auth.isManagerOptionsLab === true) {
      openToKnownBrowser(() => handleLabMessages(socket));
      return;
    }

    if (socket.handshake.auth.isLabDoor === true) {
      socket.on("askForLabPass", (onAnswer: unknown) => {
        if (typeof onAnswer !== "function") return;
        void isKnownBrowser(fingerprintBrowserKey(socket.handshake.auth)).then((isKnown) =>
          onAnswer(isKnown ? issueLabPass() : null),
        );
      });
      return;
    }

    // These show fights and bets, so they need somebody already known on the device.
    function openToKnownBrowser(open: () => void): void {
      const isAnswered = isKnownBrowser(fingerprintBrowserKey(socket.handshake.auth)).then(
        (isKnown) => {
          if (!socket.connected) return;
          if (!isKnown) {
            socket.disconnect(true);
            return;
          }
          socket.emit("serverIdentified", serverStartId);
          open();
        },
      );
      socket.use((_message, next) => void isAnswered.then(() => next()));
    }

    if (socket.handshake.auth.isPlayerConnectionsLab === true) {
      socket.emit("serverIdentified", serverStartId);
      handleConnectionsLabMessages(
        socket,
        { isOpenToAll: areLabsOpenToAll(), isAdmin: isAdminPlayer },
        playerRecords,
        connectedPlayers,
        (playerId) => activeGames.findGameView(playerId) !== undefined,
        recentPasskeys,
      );
      return;
    }

    const deviceFingerprint = fingerprintBrowserKey(socket.handshake.auth);
    if (deviceFingerprint === undefined) {
      socket.disconnect(true);
      return;
    }

    const { playerName, hasChosenName } = socket.handshake.auth;
    const isIdentified = identifyPlayer(playerRecords, deviceFingerprint, {
      playerName: readText(playerName, textLengthLimits.playerName),
      hasChosenName: hasChosenName === true,
      resumeLobby:
        socket.handshake.auth.isReconnecting === true && socket.handshake.auth.resumeLobby === true,
      isPlaying: (playerId) => activeGames.findGameView(playerId) !== undefined,
      isOpenToNewPlayers,
    }).then((identification) => {
      if (!socket.connected) return;
      const { playerId, profileStatus, deviceProfiles, canEnter, experience } = identification;
      recentPasskeys.keepOnlyFor(deviceFingerprint, playerId);
      // Before anything else, so a tab left open across an update refreshes before it shows new state.
      socket.emit("serverIdentified", serverStartId);

      // Whether that moved them out of their game on another page.
      function becomeActivePage(): "refused" | "in-game" | "ready" {
        const wasInGame = clientSockets.sockets.adapter.rooms.has(nameInGameRoom(playerId));
        const claim = activePages.claim(socket, clientSockets, playerId);
        if (claim === "refused") return "refused";
        return claim === "moved-here" && wasInGame ? "in-game" : "ready";
      }

      const arrival = canEnter ? becomeActivePage() : "ready";
      if (arrival === "refused") {
        socket.emit("playingElsewhere");
        socket.disconnect();
        return;
      }

      const isNewcomer = !experience.isIntroduced && experience.gamesFinished === 0;
      const recorder = createStepRecorder(
        journeyRecords,
        { playerId, isNewcomer },
        socket.handshake.auth,
      );
      const { recordStep } = recorder;
      recordStepsByPlayer.set(playerId, recordStep);
      socket.on("disconnect", () => {
        if (recordStepsByPlayer.get(playerId) === recordStep) recordStepsByPlayer.delete(playerId);
      });
      // A browser that reconnects says so, and has not arrived again.
      if (socket.handshake.auth.isReconnecting !== true) recordStep("arrived");
      handleJourneyMessages(socket, recorder);

      socket.emit("profileStatusUpdated", profileStatus);
      // Only for what their page says. The lab checks a passkey for itself.
      socket.emit("adminStatusUpdated", isAdminPlayer(playerId));
      socket.emit("experienceUpdated", experience);
      // Before who plays here, so that a page never offers what it is about to take away.
      socket.emit("openToNewPlayersUpdated", isOpenToNewPlayers);
      socket.emit(
        "deviceProfilesUpdated",
        deviceProfiles.map(({ name, manager, playerId: id }) => ({
          name,
          manager,
          isCurrent: id === playerId,
        })),
      );

      const account = createPlayerAccount(
        playerRecords,
        identification,
        deviceFingerprint,
        socket.handshake,
        isOpenToNewPlayers,
      );
      const stopListing = connectedPlayers.add({
        playerId,
        name: readText(playerName, textLengthLimits.playerName),
        deviceFingerprint,
        userAgent: account.userAgent,
        ipAddress: account.ipAddress,
        connectedAt: new Date(),
      });
      socket.on("disconnect", stopListing);
      // The game goes first, so a client returning to their game is not shown the lobby on the way.
      const { enterGame } = handleGameMessages(
        socket,
        clientSockets,
        playerId,
        activeGames,
        (accepted) => {
          if (accepted.kind === "place-bet") recordStep("bet-placed", accepted.size);
          if (accepted.kind === "give-order") recordStep("order-given", accepted.order.abilityName);
          if (accepted.kind === "ready") recordStep("readied");
        },
        arrival === "in-game",
      );
      if (playerRecords !== undefined) {
        handleAccountMessages(
          socket,
          clientSockets,
          account,
          playerRecords,
          () => recordStep("profile-saved"),
          (otherPlayerId) => activeGames.findGameView(otherPlayerId) !== undefined,
          isAdminPlayer,
          recentPasskeys,
        );
      }
      handleLobbyMessages(
        socket,
        clientSockets,
        playerId,
        matchmakingLobby,
        activeGames,
        account,
        canEnter,
        () => {
          if (becomeActivePage() === "in-game") enterGame();
        },
        recordStep,
      );
      // After the lobby has told this page that they left.
      socket.on("leaveLobby", () => activePages.release(socket, clientSockets, playerId));
    });
    // Whatever the client sends before then waits, rather than finding nothing listening for it.
    socket.use((_message, next) => void isIdentified.then(() => next()));
  });

  async function isKnownBrowser(deviceFingerprint: string | undefined): Promise<boolean> {
    if (isOpenToNewPlayers) return true;
    if (deviceFingerprint === undefined || playerRecords === undefined) return false;
    try {
      return (await playerRecords.listDeviceProfiles(deviceFingerprint)).length > 0;
    } catch (error: unknown) {
      console.error("Could not check who uses a browser.", error);
      return false;
    }
  }
}

function readClientSockets(): ClientSockets {
  return getRealtimeServer<MessagesToServer, MessagesToClient>();
}
