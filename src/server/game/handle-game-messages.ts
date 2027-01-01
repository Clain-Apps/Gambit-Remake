import type { ClientSocket, ClientSockets } from "@/server/client-communications/client-socket";
import { readText } from "@/server/client-communications/read-text";
import { whenClientHasGone } from "@/server/client-communications/when-client-has-gone";
import type { ManagerDecision } from "@/shared-types/game/manager-command";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { Player } from "@/shared-types/player";
import type { ActiveGames } from "./active-games";
import { readManagerCommand } from "./manager-decisions/read-manager-command";

const playerIdMaximumLength = 64;

// Passes one client's messages to the game they are in.
export function handleGameMessages(
  socket: ClientSocket,
  clientSockets: ClientSockets,
  clientId: string,
  activeGames: ActiveGames,
  onAccepted: (accepted: ManagerDecision | { kind: "ready" }) => void = () => {},
  // They were in it on another page, and have moved to this one.
  hasMovedFromGame = false,
): { enterGame(): void } {
  const inGameRoom = nameInGameRoom(clientId);

  function enterGame(): void {
    void socket.join(inGameRoom);
    activeGames.reconnect(clientId);
    socket.emit("gameViewUpdated", activeGames.findGameView(clientId) ?? null);
  }

  socket.emit("gamesBeingPlayedUpdated", activeGames.listGames());
  if (hasMovedFromGame || socket.handshake.auth.isInGame === true) enterGame();
  else {
    socket.emit("gameViewUpdated", null);
    // Their game may have started while they were away, and then it has to wait for them.
    if (!clientSockets.sockets.adapter.rooms.has(inGameRoom)) activeGames.disconnect(clientId);
  }

  socket.on("rejoinGame", enterGame);

  socket.on("arriveInGame", () => activeGames.arrive(clientId));

  socket.on("setReady", (isReady: unknown, weekNumber: unknown) => {
    if (typeof isReady !== "boolean" || typeof weekNumber !== "number") return;
    activeGames.setReady(clientId, isReady, weekNumber);
    if (isReady) onAccepted({ kind: "ready" });
  });

  socket.on("sendManagerCommand", (value: unknown, onAnswer: unknown) => {
    const command = readManagerCommand(value);
    const answer =
      command === undefined
        ? { isAccepted: false, reason: "The server did not understand that." }
        : activeGames.carryOutCommand(clientId, command);
    if (command !== undefined && answer.isAccepted) onAccepted(command.decision);
    if (typeof onAnswer === "function") onAnswer(answer);
  });

  socket.on("voteToDropPlayer", (value: unknown, isInFavour: unknown) => {
    const playerId = readText(value, playerIdMaximumLength);
    if (playerId === undefined || typeof isInFavour !== "boolean") return;
    activeGames.voteToDrop(clientId, playerId, isInFavour);
  });

  // At once, so that nobody loses time or misses a fight, however soon they are back.
  whenClientHasGone(socket, clientSockets, inGameRoom, 0, () => activeGames.disconnect(clientId));

  return { enterGame };
}

// The connections of one player that are in their game. Somebody who closed the app and came back is
// connected too, but stays in the lobby until they rejoin.
export function nameInGameRoom(playerId: string): string {
  return `in-game:${playerId}`;
}

export function bringPlayersIntoGame(clientSockets: ClientSockets, players: Player[]): void {
  for (const { id } of players) clientSockets.in(id).socketsJoin(nameInGameRoom(id));
}

export function sendGameView(
  clientSockets: ClientSockets,
  playerId: string,
  gameView: PlayerGameView,
): void {
  clientSockets.to(nameInGameRoom(playerId)).emit("gameViewUpdated", gameView);
}
