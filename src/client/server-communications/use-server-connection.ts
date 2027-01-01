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
  ProfileStatus,
  RestoredProfile,
} from "@/shared-types/player-accounts/account-messages";
import type { Player } from "@/shared-types/player";
import { addChatMessage } from "./add-chat-message";
import { connectToServer, type ServerSocket } from "./connect-to-server";
import {
  forgetPlayerName,
  readRememberedClient,
  readRememberedManager,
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
  finishPasskeySignIn(response: AuthenticationResponseJSON): Promise<RestoredProfile | null>;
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

  useEffect(() => {
    const socket = connectToServer(
      () => ({ ...readRememberedClient(), isInGame: isInGame.current }),
      setIsConnected,
    );
    socketReference.current = socket;
    socket.on("lobbyStateUpdated", setLobbyState);
    socket.on("profileStatusUpdated", setProfileStatus);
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
      // The lobby does not know who they were last time. Without that, they keep the one it dealt.
      const rememberedManager = readRememberedManager();
      if (rememberedManager === undefined) {
        rememberManager(updatedPlayer.chosenManager ?? null);
      } else if (rememberedManager !== updatedPlayer.chosenManager) {
        socket.emit("chooseManager", rememberedManager);
      }
    });

    return () => {
      socket.disconnect();
      socketReference.current = null;
    };
  }, []);

  const sendToServer = useCallback<SendToServer>((messageName, ...details) => {
    socketReference.current?.emit(messageName, ...details);
  }, []);

  async function enterLobby(playerName: string): Promise<boolean> {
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
    sendToServer,
    enterLobby,
    chooseManager,
    sendManagerCommand,
    closeGame,
  };
}
