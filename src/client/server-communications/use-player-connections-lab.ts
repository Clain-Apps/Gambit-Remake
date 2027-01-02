import { useEffect, useRef, useState } from "react";
import type { ConnectionsAnswer } from "@/shared-types/player-connections-lab/lab-messages";
import { connectToServer, type ServerSocket } from "./connect-to-server";

const refreshMilliseconds = 3000;

// A connection of its own, which is nobody's. Asks afresh every few seconds.
export function usePlayerConnectionsLab(password: string): {
  isConnected: boolean;
  // Undefined until the server has answered.
  answer: (ConnectionsAnswer & { readAt: number }) | undefined;
} {
  const socketReference = useRef<ServerSocket>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [answer, setAnswer] = useState<ConnectionsAnswer & { readAt: number }>();

  useEffect(() => {
    const socket = connectToServer(() => ({ isPlayerConnectionsLab: true }), setIsConnected);
    socketReference.current = socket;
    return () => {
      socket.disconnect();
      socketReference.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isConnected) return;
    let isCurrent = true;
    function ask(): void {
      socketReference.current?.emit("readPlayerConnections", password, (latest) => {
        if (isCurrent) setAnswer({ ...latest, readAt: Date.now() });
      });
    }
    ask();
    const timer = window.setInterval(ask, refreshMilliseconds);
    return () => {
      isCurrent = false;
      window.clearInterval(timer);
    };
  }, [isConnected, password]);

  return { isConnected, answer };
}
