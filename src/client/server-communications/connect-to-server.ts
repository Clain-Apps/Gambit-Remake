import { connectRealtime, type RealtimeClientSocket } from "@app-framework/realtime/client";
import type {
  ClientIdentity,
  GameDisplayIdentity,
} from "@/shared-types/communications/client-identity";
import type { MessagesToClient, MessagesToServer } from "@/shared-types/communications/messages";
import { createServerRestartCheck } from "./server-restart-check";

export type ServerSocket = RealtimeClientSocket<MessagesToClient, MessagesToServer>;

// The connection that players and game displays both need. It reconnects by itself.
export function connectToServer(
  readIdentity: () => ClientIdentity | GameDisplayIdentity,
  onConnectionChange: (isConnected: boolean) => void,
): ServerSocket {
  const socket = connectRealtime<MessagesToClient, MessagesToServer>({
    // Read again on every reconnection, so whatever was chosen since the page opened is included.
    auth: (sendIdentity) => sendIdentity(readIdentity()),
  });
  const hasServerRestarted = createServerRestartCheck();

  socket.on("connect", () => onConnectionChange(true));
  socket.on("disconnect", () => onConnectionChange(false));
  // A restarted server may be a newer version, which this page's older code would not understand.
  // Games do not survive a restart, so refreshing loses nothing.
  socket.on("serverIdentified", (serverStartId) => {
    if (hasServerRestarted(serverStartId)) window.location.reload();
  });
  return socket;
}
