import { connectRealtime, type RealtimeClientSocket } from "@app-framework/realtime/client";
import type {
  ClientIdentity,
  GameDisplayIdentity,
  LabDoorIdentity,
  ManagerOptionsLabIdentity,
  PlayerConnectionsLabIdentity,
} from "@/shared-types/communications/client-identity";
import type { MessagesToClient, MessagesToServer } from "@/shared-types/communications/messages";
import { keepServerClock } from "./server-clock";
import { createServerRestartCheck } from "./server-restart-check";

export type ServerSocket = RealtimeClientSocket<MessagesToClient, MessagesToServer>;

// The connection that players and game displays both need. It reconnects by itself.
export function connectToServer(
  readIdentity: () =>
    | ClientIdentity
    | GameDisplayIdentity
    | LabDoorIdentity
    | ManagerOptionsLabIdentity
    | PlayerConnectionsLabIdentity,
  onConnectionChange: (isConnected: boolean) => void,
): ServerSocket {
  const socket = connectRealtime<MessagesToClient, MessagesToServer>({
    // Read again on every reconnection, so whatever was chosen since the page opened is included.
    auth: (sendIdentity) => sendIdentity(readIdentity()),
  });
  const hasServerRestarted = createServerRestartCheck();

  const stopKeepingClock = keepServerClock(socket);
  socket.on("connect", () => onConnectionChange(true));
  socket.on("disconnect", (reason) => {
    onConnectionChange(false);
    // Closed from here, so this connection is finished with.
    if (reason === "io client disconnect") stopKeepingClock();
  });
  // A restarted server may be a newer version, which this page's older code would not understand.
  // Games do not survive a restart, so refreshing loses nothing.
  socket.on("serverIdentified", (serverStartId) => {
    if (hasServerRestarted(serverStartId)) window.location.reload();
  });
  return socket;
}
