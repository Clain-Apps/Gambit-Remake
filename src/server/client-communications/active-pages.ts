import type { ClientSocket, ClientSockets } from "./client-socket";
import { readText } from "./read-text";

const pageIdMaximumLength = 64;

// Each player plays on one page at a time, whichever of their devices it is on. The page they opened or
// used last has them, and the one before is told so.
export type ActivePages = {
  // Makes this connection's page the player's, and puts it in the room named after them. Refused to a
  // page they have since left for another, so that a phone waking up does not take them back.
  claim(
    socket: ClientSocket,
    clientSockets: ClientSockets,
    playerId: string,
  ): "already-theirs" | "moved-here" | "refused";
  // They are no longer playing as anybody here.
  release(socket: ClientSocket, clientSockets: ClientSockets, playerId: string): void;
};

export function createActivePages(): ActivePages {
  // Only for players who are connected.
  const pagesByPlayer = new Map<string, { pageId: string; leftPageIds: Set<string> }>();

  function forgetWhoeverHasGone(clientSockets: ClientSockets, playerId: string): void {
    if (!clientSockets.sockets.adapter.rooms.has(playerId)) pagesByPlayer.delete(playerId);
  }

  return {
    claim(socket, clientSockets, playerId) {
      const pageId = readPageId(socket);
      const current = pagesByPlayer.get(playerId);
      if (current?.leftPageIds.has(pageId)) return "refused";

      // Joins before the others leave, so that the player is never gone in between.
      if (!socket.rooms.has(playerId)) {
        void socket.join(playerId);
        socket.on("disconnect", () => forgetWhoeverHasGone(clientSockets, playerId));
      }
      if (current?.pageId === pageId) return "already-theirs";
      const leftPageIds = new Set(current?.leftPageIds);
      if (current !== undefined) leftPageIds.add(current.pageId);
      pagesByPlayer.set(playerId, { pageId, leftPageIds });

      for (const socketId of [...(clientSockets.sockets.adapter.rooms.get(playerId) ?? [])]) {
        const other = clientSockets.sockets.sockets.get(socketId);
        if (other === undefined || readPageId(other) === pageId) continue;
        other.emit("playingElsewhere");
        other.disconnect();
      }
      return current === undefined ? "already-theirs" : "moved-here";
    },

    release(socket, clientSockets, playerId) {
      void socket.leave(playerId);
      forgetWhoeverHasGone(clientSockets, playerId);
    },
  };
}

function readPageId(socket: ClientSocket): string {
  return readText(socket.handshake.auth.pageId, pageIdMaximumLength) ?? socket.id;
}
