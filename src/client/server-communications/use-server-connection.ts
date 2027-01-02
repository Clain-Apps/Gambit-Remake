import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/browser";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { readAllowsRecording } from "@/client/player-journey/visit";
import type { MessagesToServer } from "@/shared-types/communications/messages";
import type { GameBeingPlayed } from "@/shared-types/game/game-messages";
import type { CommandAnswer, ManagerCommand } from "@/shared-types/game/manager-command";
import type { ManagerPortrait } from "@/shared-types/game/portrait";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type {
  ChatMessage,
  EntryOutcome,
  InviteOutcome,
} from "@/shared-types/matchmaking-lobby/lobby-messages";
import type { LobbyState } from "@/shared-types/matchmaking-lobby/lobby-state";
import type {
  LinkNews,
  PlayerExperience,
  PlayerProfile,
  ProfileStatus,
  ProfileSummary,
  ProofOutcome,
} from "@/shared-types/player-accounts/account-messages";
import type { Player } from "@/shared-types/player";
import { addChatMessage } from "./add-chat-message";
import { connectToServer, type ServerSocket } from "./connect-to-server";
import {
  markNameChosen,
  readRememberedClient,
  rememberManager,
  rememberPlayerName,
} from "./remembered-client";

const answerTimeoutMilliseconds = 5000;

export type SendToServer = <MessageName extends keyof MessagesToServer>(
  messageName: MessageName,
  ...details: Parameters<MessagesToServer[MessageName]>
) => void;

// The steps of saving a profile with a passkey, and of getting it back. Each answers null, or false,
// when the server did not manage it.
export type AccountRequests = {
  readProfileSummary(): Promise<ProfileSummary | null>;
  readAccount(
    proof: AuthenticationResponseJSON | string | null,
  ): Promise<import("@/shared-types/player-accounts/account-messages").AccountDetails | null>;
  removeAccountItem(kind: string, id: string): Promise<boolean>;
  renamePasskey(id: string, name: string): Promise<boolean>;
  startPasskeySetup(): Promise<PublicKeyCredentialCreationOptionsJSON | null>;
  finishPasskeySetup(response: RegistrationResponseJSON): Promise<boolean>;
  startPasskeySignIn(): Promise<PublicKeyCredentialRequestOptionsJSON | null>;
  finishPasskeySignIn(response: AuthenticationResponseJSON): Promise<PlayerProfile | null>;
  proveProfile(response: AuthenticationResponseJSON): Promise<ProofOutcome>;
  askToLink(): Promise<string | null>;
  answerLinkRequest(requestId: string, isSame: boolean): void;
  // With the passkey's answer for a saved profile, and null for one without.
  deleteProfile(response: AuthenticationResponseJSON | null): Promise<boolean>;
};

export type ServerConnection = {
  isConnected: boolean;
  // The player has gone on on another device or in another tab, and this page has let go of them.
  isPlayingElsewhere: boolean;
  // Undefined until the server has answered, then null when the client has not set their name.
  player: Player | null | undefined;
  lobbyState: LobbyState | undefined;
  globalChat: ChatMessage[];
  gamesBeingPlayed: GameBeingPlayed[];
  gameView: PlayerGameView | null;
  // Unavailable until the server says otherwise.
  profileStatus: ProfileStatus;
  isAdmin: boolean;
  accountRequests: AccountRequests;
  // Everybody who has played on this device.
  deviceProfiles: PlayerProfile[];
  // Null until the server has answered.
  linkNews: LinkNews | null;
  // Undefined until the server has answered.
  experience: PlayerExperience | undefined;
  // Null until the server has answered.
  isOpenToNewPlayers: boolean | null;
  // Before they have a name too: then it is noted as soon as they do.
  finishIntroduction(): void;
  // Null when there can be no invites.
  readInviteCode(): Promise<string | null>;
  acceptInvite(inviteCode: string): Promise<InviteOutcome>;
  sendToServer: SendToServer;
  // Waits a while for a lost connection, and then answers that they were refused.
  enterLobby(playerName: string, isSomeoneElse: boolean): Promise<EntryOutcome>;
  // Null leaves it to the game.
  chooseManager(manager: ManagerPortrait | null): void;
  sendManagerCommand(command: ManagerCommand): Promise<CommandAnswer>;
  closeGame(): void;
  // Out of a game that is still going on. Everybody else waits for them, as if they had closed the app.
  leaveRunningGame(): void;
};

// Connects as soon as the app opens, before the client has a name, and reconnects by itself.
export function useServerConnection(): ServerConnection {
  const socketReference = useRef<ServerSocket>(null);
  // Only this page knows it, so a lost connection leads back into the game and a refresh does not.
  const isInGame = useRef(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isPlayingElsewhere, setIsPlayingElsewhere] = useState(false);
  const [player, setPlayer] = useState<Player | null>();
  const [lobbyState, setLobbyState] = useState<LobbyState>();
  const [globalChat, setGlobalChat] = useState<ChatMessage[]>([]);
  const [gamesBeingPlayed, setGamesBeingPlayed] = useState<GameBeingPlayed[]>([]);
  const [gameView, setGameView] = useState<PlayerGameView | null>(null);

  const [profileStatus, setProfileStatus] = useState<ProfileStatus>("unavailable");
  const [isAdmin, setIsAdmin] = useState(false);

  const [deviceProfiles, setDeviceProfiles] = useState<PlayerProfile[]>([]);
  const [linkNews, setLinkNews] = useState<LinkNews | null>(null);
  const [experience, setExperience] = useState<PlayerExperience>();
  const [isOpenToNewPlayers, setIsOpenToNewPlayers] = useState<boolean | null>(null);
  // They were introduced before they had a name to note it under.
  const wasIntroducedNameless = useRef(false);
  // Changes whenever the server says there is something new to read.
  const [linkNewsVersion, setLinkNewsVersion] = useState(0);

  useEffect(() => {
    let hasConnectedBefore = false;
    let resumeLobby = false;
    const socket = connectToServer(() => {
      const isReconnecting = hasConnectedBefore;
      hasConnectedBefore = true;
      return { ...readRememberedClient(), resumeLobby, isInGame: isInGame.current, isReconnecting };
    }, setIsConnected);
    socketReference.current = socket;
    socket.on("lobbyStateUpdated", setLobbyState);
    socket.on("disconnect", () => setProfileStatus("unavailable"));
    socket.on("profileStatusUpdated", setProfileStatus);
    socket.on("adminStatusUpdated", setIsAdmin);
    socket.on("experienceUpdated", setExperience);
    let profiles: PlayerProfile[] = [];
    socket.on("openToNewPlayersUpdated", setIsOpenToNewPlayers);
    socket.on("deviceProfilesUpdated", (updatedProfiles) => {
      profiles = updatedProfiles;
      setDeviceProfiles(updatedProfiles);
    });
    socket.on("playingElsewhere", () => {
      setIsPlayingElsewhere(true);
      // Connecting again by itself would take the player back.
      socket.disconnect();
    });
    socket.on("linkNewsChanged", () => setLinkNewsVersion((version) => version + 1));
    // That name is somebody else on this device. Connecting again, with it, makes this page theirs.
    socket.on("playerSwitched", (playerName) => {
      const profile = profiles.find(({ name }) => name === playerName);
      resumeLobby = true;
      rememberPlayerName(playerName);
      rememberManager(profile?.manager ?? null);
      markNameChosen();
      setLinkNews(null);
      // Dropping the transport, rather than disconnecting, makes it reconnect by itself.
      socket.io.engine.close();
    });
    socket.on("globalChatMessageSent", (chatMessage) => {
      setGlobalChat((messages) => addChatMessage(messages, chatMessage));
    });
    socket.on("gamesBeingPlayedUpdated", setGamesBeingPlayed);
    socket.on("gameViewUpdated", (updatedGameView) => {
      isInGame.current = updatedGameView !== null;
      setGameView(updatedGameView);
    });
    socket.on("playerUpdated", (updatedPlayer) => {
      setPlayer(updatedPlayer);
      resumeLobby = updatedPlayer !== null;
      if (updatedPlayer === null) return;
      markNameChosen();
      rememberPlayerName(updatedPlayer.name);
      rememberManager(updatedPlayer.chosenManager ?? null);
      if (wasIntroducedNameless.current) {
        wasIntroducedNameless.current = false;
        noteIntroduction();
      }
    });

    function noteIntroduction(): void {
      socket.emit("finishIntroduction");
      setExperience((known) => ({ gamesFinished: 0, ...known, isIntroduced: true }));
    }

    return () => {
      socket.disconnect();
      socketReference.current = null;
    };
  }, []);

  const sendToServer = useCallback<SendToServer>((messageName, ...details) => {
    socketReference.current?.emit(messageName, ...details);
  }, []);

  // What there is to know about their other devices, once they are somebody.
  const isNamed = player !== null && player !== undefined;
  useEffect(() => {
    const socket = socketReference.current;
    if (!isNamed || socket === null || profileStatus === "unavailable") return;
    let isOutOfDate = false;
    socket
      .timeout(answerTimeoutMilliseconds)
      .emitWithAck("readLinkNews")
      .then((news) => {
        if (!isOutOfDate) setLinkNews(news);
      })
      .catch(() => {});
    return () => {
      isOutOfDate = true;
    };
  }, [isNamed, profileStatus, linkNewsVersion]);

  // Joining the two is done as they connect, so start again, but never out of a game.
  const isReadyToJoin = linkNews?.isLinked === true && gameView === null;
  useEffect(() => {
    if (isReadyToJoin) window.location.reload();
  }, [isReadyToJoin]);

  async function enterLobby(playerName: string, isSomeoneElse: boolean): Promise<EntryOutcome> {
    markNameChosen();
    try {
      const socket = socketReference.current?.timeout(answerTimeoutMilliseconds);
      return (await socket?.emitWithAck("enterLobby", playerName, isSomeoneElse)) ?? "refused";
    } catch {
      return "refused";
    }
  }

  function finishIntroduction(): void {
    if (!isNamed) {
      wasIntroducedNameless.current = true;
      return;
    }
    sendToServer("finishIntroduction");
    setExperience((known) => ({ gamesFinished: 0, ...known, isIntroduced: true }));
  }

  const readInviteCode = useCallback(async (): Promise<string | null> => {
    const socket = socketReference.current?.timeout(answerTimeoutMilliseconds);
    return (await socket?.emitWithAck("readInviteCode").catch(() => null)) ?? null;
  }, []);

  const acceptInvite = useCallback(async (inviteCode: string): Promise<InviteOutcome> => {
    const socket = socketReference.current?.timeout(answerTimeoutMilliseconds);
    return (await socket?.emitWithAck("acceptInvite", inviteCode).catch(() => null)) ?? "not-found";
  }, []);

  function chooseManager(manager: ManagerPortrait | null): void {
    rememberManager(manager);
    sendToServer("chooseManager", manager);
  }

  // Always answers. A command that got no answer can be sent again with the same request id.
  const sendManagerCommand = useCallback(
    async (command: ManagerCommand): Promise<CommandAnswer> => {
      try {
        const socket = socketReference.current;
        if (socket === null) throw new Error("There is no connection.");
        return await socket
          .timeout(answerTimeoutMilliseconds)
          .emitWithAck("sendManagerCommand", command);
      } catch {
        return { isAccepted: false, reason: "The server did not answer. Try again." };
      }
    },
    [],
  );

  // One object for the life of the page, so that what depends on it does not start again.
  const accountRequests = useMemo<AccountRequests>(() => {
    function readSocket() {
      const socket = socketReference.current;
      if (socket === null) throw new Error("There is no connection.");
      // Long enough for the database.
      return socket.timeout(answerTimeoutMilliseconds);
    }
    return {
      readProfileSummary: async () =>
        await readSocket()
          .emitWithAck("readProfileSummary")
          .catch(() => null),
      readAccount: async (proof) =>
        readSocket()
          .emitWithAck("readAccount", proof)
          .catch(() => null),
      removeAccountItem: async (kind, id) =>
        readSocket()
          .emitWithAck("removeAccountItem", kind, id)
          .catch(() => false),
      renamePasskey: async (id, name) =>
        readSocket()
          .emitWithAck("renamePasskey", id, name)
          .catch(() => false),
      startPasskeySetup: async () =>
        await readSocket()
          .emitWithAck("startPasskeySetup")
          .catch(() => null),
      finishPasskeySetup: async (response) =>
        await readSocket()
          .emitWithAck("finishPasskeySetup", response)
          .catch(() => false),
      startPasskeySignIn: async () =>
        await readSocket()
          .emitWithAck("startPasskeySignIn")
          .catch(() => null),
      finishPasskeySignIn: async (response) =>
        await readSocket()
          .emitWithAck("finishPasskeySignIn", response)
          .catch(() => null),
      proveProfile: async (response) =>
        await readSocket()
          .emitWithAck("proveProfile", response)
          .catch(() => "failed" as const),
      deleteProfile: async (response) => {
        // Nothing more is written down about them while it is being deleted.
        sendToServer("allowRecording", false);
        const isDeleted = await readSocket()
          .emitWithAck("deleteProfile", response)
          .catch(() => false);
        if (isDeleted) {
          // Otherwise the lobby still knows them by this device, and lets them back in.
          sendToServer("leaveLobby");
          socketReference.current?.disconnect();
        } else sendToServer("allowRecording", readAllowsRecording());
        return isDeleted;
      },
      askToLink: async () => {
        const code = await readSocket()
          .emitWithAck("askToLink")
          .catch(() => null);
        setLinkNewsVersion((version) => version + 1);
        return code;
      },
      answerLinkRequest: (requestId, isSame) => {
        socketReference.current?.emit("answerLinkRequest", requestId, isSame);
      },
    };
  }, [sendToServer]);

  function closeGame(): void {
    isInGame.current = false;
    setGameView(null);
  }

  function leaveRunningGame(): void {
    closeGame();
    // Dropping the transport, rather than disconnecting, makes it reconnect by itself, now in the lobby.
    socketReference.current?.io.engine.close();
  }

  return {
    isConnected,
    isPlayingElsewhere,
    player,
    lobbyState,
    globalChat,
    gamesBeingPlayed,
    gameView,
    profileStatus,
    isAdmin,
    accountRequests,
    deviceProfiles,
    linkNews,
    experience,
    isOpenToNewPlayers,
    finishIntroduction,
    readInviteCode,
    acceptInvite,
    sendToServer,
    enterLobby,
    chooseManager,
    sendManagerCommand,
    closeGame,
    leaveRunningGame,
  };
}
