import type { ClientSocket, ClientSockets } from "./client-socket";

// Refreshing the page closes the connection and opens a new one a moment later, and a client can have
// several tabs open. They have only gone when they still have no connection after this many seconds.
export function whenClientHasGone(
  socket: ClientSocket,
  clientSockets: ClientSockets,
  clientId: string,
  secondsToReconnect: number,
  handleClientGone: () => void,
): void {
  socket.on("disconnect", () => {
    setTimeout(() => {
      const isConnected = clientSockets.sockets.adapter.rooms.has(clientId);
      if (!isConnected) handleClientGone();
    }, secondsToReconnect * 1000);
  });
}
