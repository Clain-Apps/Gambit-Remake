import type { ClientSocket, ClientSockets } from "@/server/client-communications/client-socket";
import { readText } from "@/server/client-communications/read-text";
import { whenClientHasGone } from "@/server/client-communications/when-client-has-gone";
import type { ActiveGames } from "./active-games";
import { readManagerCommand } from "./manager-decisions/read-manager-command";

const playerIdMaximumLength = 64;

// Passes one client's messages to the game they are in.
export function handleGameMessages(
  socket: ClientSocket,
  clientSockets: ClientSockets,
  clientId: string,
  activeGames: ActiveGames,
): void {
  activeGames.reconnect(clientId);
  socket.emit("gameViewUpdated", activeGames.findGameView(clientId) ?? null);

  socket.on("arriveInGame", () => activeGames.arrive(clientId));

  socket.on("setReady", (isReady: unknown, weekNumber: unknown) => {
    if (typeof isReady !== "boolean" || typeof weekNumber !== "number") return;
    activeGames.setReady(clientId, isReady, weekNumber);
  });

  socket.on("sendManagerCommand", (value: unknown, onAnswer: unknown) => {
    const command = readManagerCommand(value);
    const answer =
      command === undefined
        ? { isAccepted: false, reason: "The server did not understand that." }
        : activeGames.carryOutCommand(clientId, command);
    if (typeof onAnswer === "function") onAnswer(answer);
  });

  socket.on("voteToDropPlayer", (value: unknown, isInFavour: unknown) => {
    const playerId = readText(value, playerIdMaximumLength);
    if (playerId === undefined || typeof isInFavour !== "boolean") return;
    activeGames.voteToDrop(clientId, playerId, isInFavour);
  });

  // At once, so that nobody loses time or misses a fight, however soon they are back.
  whenClientHasGone(socket, clientSockets, clientId, 0, () => activeGames.disconnect(clientId));
}
