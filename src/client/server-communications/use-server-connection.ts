import { useCallback, useEffect, useRef, useState } from "react";
import { connectRealtime, type RealtimeClientSocket } from "@app-framework/realtime/client";
import type { MessagesToClient, MessagesToServer } from "@/shared-types/communications/messages";
import type { CommandAnswer, ManagerCommand } from "@/shared-types/game/manager-command";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { LobbyState } from "@/shared-types/matchmaking-lobby/lobby-state";
import type { Player } from "@/shared-types/player";
import { forgetPlayerName, readRememberedClient, rememberPlayerName } from "./remembered-client";
import { createServerRestartCheck } from "./server-restart-check";

const answerTimeoutMilliseconds = 5000;

export type SendToServer = <MessageName extends keyof MessagesToServer>(
  messageName: MessageName,
  ...details: Parameters<MessagesToServer[MessageName]>
) => void;

export type ServerConnection = {
  isConnected: boolean;
  // Undefined until the server has answered, then null when the client has not set their name.
  player: Player | null | undefined;
  lobbyState: LobbyState | undefined;
  gameView: PlayerGameView | null;
  sendToServer: SendToServer;
  // Waits a while for a lost connection, and then answers false.
  enterLobby(playerName: string): Promise<boolean>;
  sendManagerCommand(command: ManagerCommand): Promise<CommandAnswer>;
  closeGame(): void;
};

// Connects as soon as the app opens, before the client has a name, and reconnects by itself.
export function useServerConnection(): ServerConnection {
  const socketReference = useRef<RealtimeClientSocket<MessagesToClient, MessagesToServer>>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [player, setPlayer] = useState<Player | null>();
  const [lobbyState, setLobbyState] = useState<LobbyState>();
  const [gameView, setGameView] = useState<PlayerGameView | null>(null);

  useEffect(() => {
    const socket = connectRealtime<MessagesToClient, MessagesToServer>({
      // Read again on every reconnection, so a name set since the page opened is included.
      auth: (sendIdentity) => sendIdentity(readRememberedClient()),
    });
    socketReference.current = socket;
    const hasServerRestarted = createServerRestartCheck();

    socket.on("connect", () => setIsConnected(true));
    socket.on("disconnect", () => setIsConnected(false));
    // A restarted server may be a newer version, which this page's older code would not understand.
    // Games do not survive a restart, so refreshing loses nothing.
    socket.on("serverIdentified", (serverStartId) => {
      if (hasServerRestarted(serverStartId)) window.location.reload();
    });
    socket.on("lobbyStateUpdated", setLobbyState);
    socket.on("gameViewUpdated", setGameView);
    socket.on("playerUpdated", (updatedPlayer) => {
      setPlayer(updatedPlayer);
      if (updatedPlayer === null) forgetPlayerName();
      else rememberPlayerName(updatedPlayer.name);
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

  function closeGame(): void {
    setGameView(null);
  }

  return {
    isConnected,
    player,
    lobbyState,
    gameView,
    sendToServer,
    enterLobby,
    sendManagerCommand,
    closeGame,
  };
}
