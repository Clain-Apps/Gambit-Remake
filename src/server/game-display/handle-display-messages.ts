import type { ClientSocket, ClientSockets } from "@/server/client-communications/client-socket";
import { readText } from "@/server/client-communications/read-text";
import type { ActiveGames } from "@/server/game/active-games";
import type { MatchmakingLobby } from "@/server/matchmaking-lobby/matchmaking-lobby";
import type { GameDisplayView } from "@/shared-types/game/game-display-view";

const everyDisplayRoom = "game-displays";
const gameIdMaximumLength = 64;

// Serves one game display: a screen the whole room watches. It is not a player, so it takes no seat,
// and nothing it sends reaches the lobby or a game. All it can do is choose what to watch.
export function handleDisplayMessages(
  socket: ClientSocket,
  matchmakingLobby: MatchmakingLobby,
  activeGames: ActiveGames,
): void {
  let watchedGameId: string | undefined;

  function watchGame(value: unknown): void {
    if (watchedGameId !== undefined) void socket.leave(nameDisplayRoom(watchedGameId));
    watchedGameId = readText(value, gameIdMaximumLength);
    if (watchedGameId !== undefined) void socket.join(nameDisplayRoom(watchedGameId));
    const gameDisplayView =
      watchedGameId === undefined ? undefined : activeGames.findGameDisplayView(watchedGameId);
    socket.emit("gameDisplayViewUpdated", gameDisplayView ?? null);
  }

  void socket.join(everyDisplayRoom);
  // A display that lost its connection goes straight back to its game.
  watchGame(socket.handshake.auth.watchedGameId);
  // The lobby tells every connection about its changes, and so displays too.
  socket.emit("lobbyStateUpdated", matchmakingLobby.readLobbyState());
  socket.emit("gamesBeingPlayedUpdated", activeGames.listGames());

  socket.on("watchGame", watchGame);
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
