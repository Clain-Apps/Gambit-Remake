import { useEffect, useRef, useState } from "react";
import { connectRealtime, type RealtimeClientSocket } from "@app-framework/realtime/client";
import type { GameClientEvents, GameServerEvents } from "@/shared-types/communications/game-events";
import type {
  LobbyClientEvents,
  LobbyHandshake,
  LobbyServerEvents,
} from "@/shared-types/communications/lobby-events";
import type { LobbyState } from "@/shared-types/communications/lobby-state";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { Player } from "@/shared-types/player";

export type ConnectionStatus = "connecting" | "connected" | "disconnected";

export type ServerConnection = {
  connectionStatus: ConnectionStatus;
  lobbyState: LobbyState | undefined;
  gameView: PlayerGameView | undefined;
  createGame(): void;
  joinGame(gameId: string): void;
  leaveGame(): void;
  startGame(): void;
  setReady(isReady: boolean): void;
  stopGame(): void;
  returnToLobby(): void;
  sendGlobalChatMessage(message: string): void;
};

type ServerSocket = RealtimeClientSocket<
  LobbyServerEvents & GameServerEvents,
  LobbyClientEvents & GameClientEvents
>;

export function useServerConnection(player: Player): ServerConnection {
  const socketReference = useRef<ServerSocket | undefined>(undefined);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("connecting");
  const [lobbyState, setLobbyState] = useState<LobbyState>();
  const [gameView, setGameView] = useState<PlayerGameView>();

  useEffect(() => {
    const handshake: LobbyHandshake = { playerId: player.id, playerName: player.name };
    const socket: ServerSocket = connectRealtime({ auth: handshake });
    socketReference.current = socket;

    socket.on("connect", () => {
      setConnectionStatus("connected");
      // The server sends the game again if it is still running.
      setGameView(undefined);
    });
    socket.on("disconnect", () => setConnectionStatus("disconnected"));
    socket.on("lobbyStateUpdated", setLobbyState);
    socket.on("gameViewUpdated", setGameView);

    return () => {
      socket.disconnect();
      socketReference.current = undefined;
    };
  }, [player.id, player.name]);

  return {
    connectionStatus,
    lobbyState,
    gameView,
    createGame() {
      socketReference.current?.emit("createGame");
    },
    joinGame(gameId) {
      socketReference.current?.emit("joinGame", gameId);
    },
    leaveGame() {
      socketReference.current?.emit("leaveGame");
    },
    startGame() {
      socketReference.current?.emit("startGame");
    },
    setReady(isReady) {
      socketReference.current?.emit("setReady", isReady);
    },
    stopGame() {
      socketReference.current?.emit("stopGame");
    },
    returnToLobby() {
      setGameView(undefined);
    },
    sendGlobalChatMessage(message) {
      socketReference.current?.emit("sendGlobalChatMessage", message);
    },
  };
}
