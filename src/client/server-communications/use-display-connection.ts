import { useEffect, useRef, useState } from "react";
import type { GameDisplayView } from "@/shared-types/game/game-display-view";
import type { GameBeingPlayed } from "@/shared-types/game/game-messages";
import type { ChatMessage } from "@/shared-types/matchmaking-lobby/lobby-messages";
import type { LobbyState } from "@/shared-types/matchmaking-lobby/lobby-state";
import { addChatMessage } from "./add-chat-message";
import { connectToServer, type ServerSocket } from "./connect-to-server";
import {
  readGameDisplayIdentity,
  readWatchedGame,
  rememberWatchedGame,
} from "./remembered-display";

export type DisplayConnection = {
  isConnected: boolean;
  // Undefined until the server has answered.
  lobbyState: LobbyState | undefined;
  globalChat: ChatMessage[];
  gamesBeingPlayed: GameBeingPlayed[];
  watchedGameId: string | null;
  // Null when the chosen game has not started.
  gameDisplayView: GameDisplayView | null;
  watchGame(gameId: string | null): void;
};

// A game display's connection. It has no player, and can only choose which game to watch.
export function useDisplayConnection(): DisplayConnection {
  const socketReference = useRef<ServerSocket>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lobbyState, setLobbyState] = useState<LobbyState>();
  const [globalChat, setGlobalChat] = useState<ChatMessage[]>([]);
  const [gamesBeingPlayed, setGamesBeingPlayed] = useState<GameBeingPlayed[]>([]);
  const [watchedGameId, setWatchedGameId] = useState(readWatchedGame);
  const [gameDisplayView, setGameDisplayView] = useState<GameDisplayView | null>(null);

  useEffect(() => {
    const socket = connectToServer(readGameDisplayIdentity, setIsConnected);
    socketReference.current = socket;
    socket.on("lobbyStateUpdated", setLobbyState);
    socket.on("globalChatMessageSent", (chatMessage) => {
      setGlobalChat((messages) => addChatMessage(messages, chatMessage));
    });
    socket.on("gamesBeingPlayedUpdated", setGamesBeingPlayed);
    socket.on("gameDisplayViewUpdated", setGameDisplayView);
    return () => {
      socket.disconnect();
      socketReference.current = null;
    };
  }, []);

  function watchGame(gameId: string | null): void {
    rememberWatchedGame(gameId);
    setWatchedGameId(gameId);
    setGameDisplayView(null);
    socketReference.current?.emit("watchGame", gameId);
  }

  return {
    isConnected,
    lobbyState,
    globalChat,
    gamesBeingPlayed,
    watchedGameId,
    gameDisplayView,
    watchGame,
  };
}
