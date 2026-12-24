import { expect, it, vi } from "vitest";
import type { ClientSocket } from "@/server/client-communications/client-socket";
import { createActiveGames } from "@/server/game/active-games";
import { createMatchmakingLobby } from "@/server/matchmaking-lobby/matchmaking-lobby";
import { handleDisplayMessages } from "./handle-display-messages";

const alice = { id: "alice-id", name: "Alice" };

function connectDisplay(watchedGameId?: string) {
  const matchmakingLobby = createMatchmakingLobby();
  const activeGames = createActiveGames(vi.fn(), vi.fn());
  const handlers = new Map<string, (...details: unknown[]) => void>();
  const socket = {
    handshake: { auth: { isGameDisplay: true, watchedGameId } },
    join: vi.fn(),
    leave: vi.fn(),
    emit: vi.fn(),
    on: (name: string, handler: (...details: unknown[]) => void) => handlers.set(name, handler),
  };
  function connect(): void {
    handleDisplayMessages(socket as unknown as ClientSocket, matchmakingLobby, activeGames);
  }
  return { matchmakingLobby, activeGames, handlers, socket, connect };
}

it("listens to nothing but the choice of a game, so a display cannot play", () => {
  const { handlers, connect } = connectDisplay();
  connect();
  expect([...handlers.keys()]).toEqual(["watchGame"]);
});

it("takes no seat in the lobby, and offers the games in it", () => {
  const { matchmakingLobby, socket, connect } = connectDisplay();
  matchmakingLobby.enter(alice);
  matchmakingLobby.createGame(alice.id);
  connect();
  const { onlinePlayers, gamesBeingCreated } = matchmakingLobby.readLobbyState();
  expect(onlinePlayers).toEqual([alice]);
  expect(gamesBeingCreated[0].players).toEqual([alice]);
  expect(socket.emit).toHaveBeenCalledWith("gamesToWatchUpdated", [
    { id: gamesBeingCreated[0].id, playerNames: ["Alice"], hasStarted: false },
  ]);
});

it("goes straight back to its game after losing the connection", async () => {
  const { activeGames, socket, connect } = connectDisplay("game-id");
  const gameOver = activeGames.startGame("game-id", alice.id, [alice]);
  connect();
  expect(socket.emit).toHaveBeenCalledWith(
    "gameDisplayViewUpdated",
    expect.objectContaining({ weekStage: "managers-arriving" }),
  );
  activeGames.stopGame(alice.id);
  await gameOver;
});

it("shows nothing for a game that is not there, or that makes no sense", () => {
  const { handlers, socket, connect } = connectDisplay();
  connect();
  for (const gameId of ["gone", { id: "game-id" }, null]) {
    socket.emit.mockClear();
    handlers.get("watchGame")!(gameId);
    expect(socket.emit).toHaveBeenCalledWith("gameDisplayViewUpdated", null);
  }
});
