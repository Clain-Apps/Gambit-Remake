import { useEffect, useRef, useState } from "react";
import { connectRealtime, type RealtimeClientSocket } from "@app-framework/realtime/client";
import type { GameClientEvents, GameServerEvents } from "@/shared-types/communications/game-events";
import type {
  LobbyClientEvents,
  LobbyHandshake,
  LobbyServerEvents,
} from "@/shared-types/communications/lobby-events";
import type { LobbyPlayer, LobbyState } from "@/shared-types/communications/lobby-state";
import type { GameState } from "@/shared-types/game/game-state";

export type ConnectionStatus = "connecting" | "connected" | "disconnected";

export type ServerConnection = {
  connectionStatus: ConnectionStatus;
  lobbyState: LobbyState | undefined;
  gameState: GameState | undefined;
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

export function useServerConnection(player: LobbyPlayer): ServerConnection {
  const socketReference = useRef<ServerSocket | undefined>(undefined);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("connecting");
  const [lobbyState, setLobbyState] = useState<LobbyState>();
  const [gameState, setGameState] = useState<GameState>();

  useEffect(() => {
    const handshake: LobbyHandshake = { playerId: player.id, playerName: player.name };
    const socket: ServerSocket = connectRealtime({ auth: handshake });
    socketReference.current = socket;

    socket.on("connect", () => {
      setConnectionStatus("connected");
      // The server sends the game again if it is still running.
      setGameState(undefined);
    });
    socket.on("disconnect", () => setConnectionStatus("disconnected"));
    socket.on("lobbyStateUpdated", setLobbyState);
    socket.on("gameStateUpdated", setGameState);

    return () => {
      socket.disconnect();
      socketReference.current = undefined;
    };
  }, [player.id, player.name]);

  return {
    connectionStatus,
    lobbyState,
    gameState,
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
      setGameState(undefined);
    },
    sendGlobalChatMessage(message) {
      socketReference.current?.emit("sendGlobalChatMessage", message);
    },
  };
}
