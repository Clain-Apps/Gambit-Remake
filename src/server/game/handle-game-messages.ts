import type { ClientSocket } from "@/server/client-communications/client-socket";
import type { ActiveGames } from "./active-games";
import { readManagerCommand } from "./manager-decisions/read-manager-command";

// Passes one client's messages to the game they are in.
export function handleGameMessages(
  socket: ClientSocket,
  clientId: string,
  activeGames: ActiveGames,
): void {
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

  socket.on("stopGame", () => activeGames.stopGame(clientId));
}
