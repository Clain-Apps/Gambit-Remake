import type { ClientSocket, ClientSockets } from "@/server/client-communications/client-socket";
import { readText } from "@/server/client-communications/read-text";
import type { ActiveGames } from "@/server/game/active-games";
import type { MatchmakingLobby } from "@/server/matchmaking-lobby/matchmaking-lobby";
import type { GameDisplayView } from "@/shared-types/game/game-display-view";
import type { GameToWatch } from "@/shared-types/game-display/display-messages";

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
  socket.emit("gamesToWatchUpdated", listGamesToWatch(matchmakingLobby, activeGames));

  socket.on("watchGame", watchGame);
}

export function announceGamesToWatch(
  clientSockets: ClientSockets,
  matchmakingLobby: MatchmakingLobby,
  activeGames: ActiveGames,
): void {
  clientSockets
    .to(everyDisplayRoom)
    .emit("gamesToWatchUpdated", listGamesToWatch(matchmakingLobby, activeGames));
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

function listGamesToWatch(
  matchmakingLobby: MatchmakingLobby,
  activeGames: ActiveGames,
): GameToWatch[] {
  const gamesInLobby = matchmakingLobby.readLobbyState().gamesBeingCreated;
  return [
    ...gamesInLobby.map(({ id, players }) => ({
      id,
      playerNames: players.map(({ name }) => name),
      hasStarted: false,
    })),
    ...activeGames
      .listGames()
      .map(({ id, playerNames }) => ({ id, playerNames, hasStarted: true })),
  ];
}
