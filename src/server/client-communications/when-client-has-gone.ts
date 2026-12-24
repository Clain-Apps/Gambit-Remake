import type { ClientSocket, ClientSockets } from "./client-socket";

// Refreshing the page closes the connection and opens a new one a moment later, and a client can have
// several tabs open. They have only gone when none is left in the room after this many seconds.
export function whenClientHasGone(
  socket: ClientSocket,
  clientSockets: ClientSockets,
  roomName: string,
  secondsToReconnect: number,
  handleClientGone: () => void,
): void {
  socket.on("disconnect", () => {
    setTimeout(() => {
      const isConnected = clientSockets.sockets.adapter.rooms.has(roomName);
      if (!isConnected) handleClientGone();
    }, secondsToReconnect * 1000);
  });
}
