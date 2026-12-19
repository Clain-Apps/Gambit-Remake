import { useEffect, useRef, useState } from "react";
import { connectRealtime, type RealtimeClientSocket } from "@app-framework/realtime/client";
import type {
  LobbyClientEvents,
  LobbyHandshake,
  LobbyServerEvents,
} from "@/shared-types/communications/lobby-events";
import type { LobbyPlayer, LobbyState } from "@/shared-types/communications/lobby-state";

export type LobbyConnectionStatus = "connecting" | "connected" | "disconnected";

export type LobbyConnection = {
  connectionStatus: LobbyConnectionStatus;
  lobbyState: LobbyState | undefined;
  createGame(): void;
  joinGame(gameId: string): void;
  leaveGame(): void;
  sendGlobalChatMessage(message: string): void;
};

type LobbySocket = RealtimeClientSocket<LobbyServerEvents, LobbyClientEvents>;

export function useLobbyConnection(player: LobbyPlayer): LobbyConnection {
  const socketReference = useRef<LobbySocket | undefined>(undefined);
  const [connectionStatus, setConnectionStatus] = useState<LobbyConnectionStatus>("connecting");
  const [lobbyState, setLobbyState] = useState<LobbyState>();

  useEffect(() => {
    const handshake: LobbyHandshake = { playerId: player.id, playerName: player.name };
    const socket: LobbySocket = connectRealtime({ auth: handshake });
    socketReference.current = socket;

    socket.on("connect", () => setConnectionStatus("connected"));
    socket.on("disconnect", () => setConnectionStatus("disconnected"));
    socket.on("lobbyStateUpdated", setLobbyState);

    return () => {
      socket.disconnect();
      socketReference.current = undefined;
    };
  }, [player.id, player.name]);

  return {
    connectionStatus,
    lobbyState,
    createGame() {
      socketReference.current?.emit("createGame");
    },
    joinGame(gameId) {
      socketReference.current?.emit("joinGame", gameId);
    },
    leaveGame() {
      socketReference.current?.emit("leaveGame");
    },
    sendGlobalChatMessage(message) {
      socketReference.current?.emit("sendGlobalChatMessage", message);
    },
  };
}
