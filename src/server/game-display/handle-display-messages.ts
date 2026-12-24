import type { ClientSocket, ClientSockets } from "@/server/client-communications/client-socket";
import { readText } from "@/server/client-communications/read-text";
import type { ActiveGames } from "@/server/game/active-games";
import type { MatchmakingLobby } from "@/server/matchmaking-lobby/matchmaking-lobby";
import type { GameDisplayView } from "@/shared-types/game/game-display-view";

const everyDisplayRoom = "game-displays";
const gameIdMaximumLength = 64;

// Serves one game display: a screen the whole room watches. It is not a player, so it takes no seat,
// and it can change nothing in a game. All it can do is choose what to watch, which the lobby shows.
export function handleDisplayMessages(
  socket: ClientSocket,
  clientSockets: ClientSockets,
  matchmakingLobby: MatchmakingLobby,
  activeGames: ActiveGames,
): void {
  let watchedGameId: string | undefined;

  // Tells everybody in the lobby, and this display too.
  function announceGameOnDisplay(gameId: string | undefined): void {
    matchmakingLobby.setGameOnDisplay(socket.id, gameId);
    clientSockets.emit("lobbyStateUpdated", matchmakingLobby.readLobbyState());
  }

  function watchGame(value: unknown): void {
    if (watchedGameId !== undefined) void socket.leave(nameDisplayRoom(watchedGameId));
    watchedGameId = readText(value, gameIdMaximumLength);
    if (watchedGameId !== undefined) void socket.join(nameDisplayRoom(watchedGameId));
    const gameDisplayView =
      watchedGameId === undefined ? undefined : activeGames.findGameDisplayView(watchedGameId);
    socket.emit("gameDisplayViewUpdated", gameDisplayView ?? null);
    announceGameOnDisplay(watchedGameId);
  }

  void socket.join(everyDisplayRoom);
  // A display that lost its connection goes straight back to its game.
  watchGame(socket.handshake.auth.watchedGameId);
  socket.emit("gamesBeingPlayedUpdated", activeGames.listGames());

  socket.on("watchGame", watchGame);
  socket.on("disconnect", () => announceGameOnDisplay(undefined));
}

export function announceGamesBeingPlayed(
  clientSockets: ClientSockets,
  activeGames: ActiveGames,
): void {
  clientSockets.to(everyDisplayRoom).emit("gamesBeingPlayedUpdated", activeGames.listGames());
}

export function sendGameDisplayView(
  clientSockets: ClientSockets,
  gameId: string,
  gameDisplayView: GameDisplayView,
): void {
  clientSockets.to(nameDisplayRoom(gameId)).emit("gameDisplayViewUpdated", gameDisplayView);
}

function nameDisplayRoom(gameId: string): string {
  return `displays-of-game:${gameId}`;
}
