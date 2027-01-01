import { expect, it, vi } from "vitest";
import type { ClientSocket, ClientSockets } from "@/server/client-communications/client-socket";
import { createActiveGames } from "@/server/game/active-games";
import { createTestAnnouncements } from "@/server/game/game-for-tests";
import { createMatchmakingLobby } from "@/server/matchmaking-lobby/matchmaking-lobby";
import { handleDisplayMessages } from "./handle-display-messages";

const alice = { id: "alice-id", name: "Alice", chosenManager: "manager-01" as const };

function connectDisplay(watchedGameId?: string) {
  const matchmakingLobby = createMatchmakingLobby();
  const sendGameView = vi.fn();
  const activeGames = createActiveGames({
    ...createTestAnnouncements(),
    sendGameView,
    readIsOnGameDisplay: matchmakingLobby.isGameOnDisplay,
  });
  const handlers = new Map<string, (...details: unknown[]) => void>();
  const clientSockets = { emit: vi.fn() };
  const socket = {
    id: "television",
    handshake: { auth: { isGameDisplay: true, watchedGameId } },
    join: vi.fn(),
    leave: vi.fn(),
    emit: vi.fn(),
    on: (name: string, handler: (...details: unknown[]) => void) => handlers.set(name, handler),
  };
  function connect(): void {
    handleDisplayMessages(
      socket as unknown as ClientSocket,
      clientSockets as unknown as ClientSockets,
      matchmakingLobby,
      activeGames,
    );
  }
  return { matchmakingLobby, activeGames, sendGameView, handlers, clientSockets, socket, connect };
}

it("listens to nothing but the choice of a game, so a display cannot play", () => {
  const { handlers, connect } = connectDisplay();
  connect();
  expect([...handlers.keys()]).toEqual(["watchGame", "disconnect"]);
});

it("takes no seat in the lobby, and sees what everybody in it sees", () => {
  const { matchmakingLobby, clientSockets, socket, connect } = connectDisplay();
  matchmakingLobby.enter(alice);
  matchmakingLobby.createGame(alice.id);
  connect();
  const lobbyState = matchmakingLobby.readLobbyState();
  expect(lobbyState.onlinePlayers).toEqual([alice]);
  expect(lobbyState.gamesBeingCreated[0].players).toEqual([alice]);
  expect(clientSockets.emit).toHaveBeenCalledWith("lobbyStateUpdated", lobbyState);
  expect(socket.emit).toHaveBeenCalledWith("gamesBeingPlayedUpdated", []);
});

it("tells the lobby when it joins a game, and when it has gone", () => {
  const { matchmakingLobby, handlers, clientSockets, connect } = connectDisplay();
  matchmakingLobby.enter(alice);
  matchmakingLobby.createGame(alice.id);
  const [game] = matchmakingLobby.readLobbyState().gamesBeingCreated;
  connect();

  handlers.get("watchGame")!(game.id);
  expect(clientSockets.emit).toHaveBeenLastCalledWith(
    "lobbyStateUpdated",
    expect.objectContaining({ gameIdsOnDisplays: [game.id] }),
  );
  handlers.get("disconnect")!();
  expect(clientSockets.emit).toHaveBeenLastCalledWith(
    "lobbyStateUpdated",
    expect.objectContaining({ gameIdsOnDisplays: [] }),
  );
});

it("goes straight back to its game after losing the connection", () => {
  // The game is left waiting for Alice.
  vi.useFakeTimers();
  const { activeGames, socket, connect } = connectDisplay("game-id");
  void activeGames.startGame("game-id", alice.id, [alice], "latest");
  connect();
  expect(socket.emit).toHaveBeenCalledWith(
    "gameDisplayViewUpdated",
    expect.objectContaining({ weekStage: "managers-arriving" }),
  );
  vi.useRealTimers();
});

it("tells the players when it joins their game and when it has gone, so that phones can go silent", () => {
  // The game is left waiting for Alice.
  vi.useFakeTimers();
  const { activeGames, sendGameView, handlers, connect } = connectDisplay();
  void activeGames.startGame("game-id", alice.id, [alice], "latest");
  expect(activeGames.findGameView(alice.id)?.isOnGameDisplay).toBe(false);
  connect();
  function expectLastView(isOnGameDisplay: boolean): void {
    expect(sendGameView).toHaveBeenLastCalledWith(
      alice.id,
      expect.objectContaining({ isOnGameDisplay }),
    );
  }

  handlers.get("watchGame")!("game-id");
  expectLastView(true);
  handlers.get("watchGame")!(null);
  expectLastView(false);
  handlers.get("watchGame")!("game-id");
  handlers.get("disconnect")!();
  expectLastView(false);
  vi.useRealTimers();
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
