import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/browser";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MessagesToServer } from "@/shared-types/communications/messages";
import type { GameBeingPlayed } from "@/shared-types/game/game-messages";
import type { CommandAnswer, ManagerCommand } from "@/shared-types/game/manager-command";
import type { ManagerPortrait } from "@/shared-types/game/portrait";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { ChatMessage } from "@/shared-types/matchmaking-lobby/lobby-messages";
import type { LobbyState } from "@/shared-types/matchmaking-lobby/lobby-state";
import type {
  LinkNews,
  PlayerProfile,
  ProfileStatus,
} from "@/shared-types/player-accounts/account-messages";
import type { Player } from "@/shared-types/player";
import { addChatMessage } from "./add-chat-message";
import { connectToServer, type ServerSocket } from "./connect-to-server";
import {
  forgetPlayerName,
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
  startPasskeySetup(): Promise<PublicKeyCredentialCreationOptionsJSON | null>;
  finishPasskeySetup(response: RegistrationResponseJSON): Promise<boolean>;
  startPasskeySignIn(): Promise<PublicKeyCredentialRequestOptionsJSON | null>;
  finishPasskeySignIn(response: AuthenticationResponseJSON): Promise<PlayerProfile | null>;
  askToLink(): Promise<string | null>;
  answerLinkRequest(requestId: string, isSame: boolean): void;
};

export type ServerConnection = {
  isConnected: boolean;
  // Undefined until the server has answered, then null when the client has not set their name.
  player: Player | null | undefined;
  lobbyState: LobbyState | undefined;
  globalChat: ChatMessage[];
  gamesBeingPlayed: GameBeingPlayed[];
  gameView: PlayerGameView | null;
  // Unavailable until the server says otherwise.
  profileStatus: ProfileStatus;
  accountRequests: AccountRequests;
  // Everybody who has played on this device.
  deviceProfiles: PlayerProfile[];
  // Null until the server has answered.
  linkNews: LinkNews | null;
  sendToServer: SendToServer;
  // Waits a while for a lost connection, and then answers false.
  enterLobby(playerName: string): Promise<boolean>;
  // Null leaves it to the game.
  chooseManager(manager: ManagerPortrait | null): void;
  sendManagerCommand(command: ManagerCommand): Promise<CommandAnswer>;
  closeGame(): void;
};

// Connects as soon as the app opens, before the client has a name, and reconnects by itself.
export function useServerConnection(): ServerConnection {
  const socketReference = useRef<ServerSocket>(null);
  // Only this page knows it, so a lost connection leads back into the game and a refresh does not.
  const isInGame = useRef(false);
  const [isConnected, setIsConnected] = useState(false);
  const [player, setPlayer] = useState<Player | null>();
  const [lobbyState, setLobbyState] = useState<LobbyState>();
  const [globalChat, setGlobalChat] = useState<ChatMessage[]>([]);
  const [gamesBeingPlayed, setGamesBeingPlayed] = useState<GameBeingPlayed[]>([]);
  const [gameView, setGameView] = useState<PlayerGameView | null>(null);

  const [profileStatus, setProfileStatus] = useState<ProfileStatus>("unavailable");

  const [deviceProfiles, setDeviceProfiles] = useState<PlayerProfile[]>([]);
  const [linkNews, setLinkNews] = useState<LinkNews | null>(null);
  // Changes whenever the server says there is something new to read.
  const [linkNewsVersion, setLinkNewsVersion] = useState(0);

  useEffect(() => {
    const socket = connectToServer(
      () => ({ ...readRememberedClient(), isInGame: isInGame.current }),
      setIsConnected,
    );
    socketReference.current = socket;
    socket.on("lobbyStateUpdated", setLobbyState);
    socket.on("profileStatusUpdated", setProfileStatus);
    let profiles: PlayerProfile[] = [];
    socket.on("deviceProfilesUpdated", (updatedProfiles) => {
      profiles = updatedProfiles;
      setDeviceProfiles(updatedProfiles);
    });
    socket.on("linkNewsChanged", () => setLinkNewsVersion((version) => version + 1));
    // That name is somebody else on this device. Connecting again, with it, makes this page theirs.
    socket.on("playerSwitched", (playerName) => {
      const profile = profiles.find(({ name }) => name === playerName);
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
      if (updatedPlayer === null) {
        forgetPlayerName();
        return;
      }
      rememberPlayerName(updatedPlayer.name);
      rememberManager(updatedPlayer.chosenManager ?? null);
    });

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

  async function enterLobby(playerName: string): Promise<boolean> {
    markNameChosen();
    try {
      const socket = socketReference.current?.timeout(answerTimeoutMilliseconds);
      return (await socket?.emitWithAck("enterLobby", playerName)) ?? false;
    } catch {
      return false;
    }
  }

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
  }, []);

  function closeGame(): void {
    isInGame.current = false;
    setGameView(null);
  }

  return {
    isConnected,
    player,
    lobbyState,
    globalChat,
    gamesBeingPlayed,
    gameView,
    profileStatus,
    accountRequests,
    deviceProfiles,
    linkNews,
    sendToServer,
    enterLobby,
    chooseManager,
    sendManagerCommand,
    closeGame,
  };
}
