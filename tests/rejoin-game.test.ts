import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ClientSocket, ClientSockets } from "@/server/client-communications/client-socket";
import { createActiveGames } from "@/server/game/active-games";
import { createTestAnnouncements } from "@/server/game/game-for-tests";
import { handleGameMessages, nameInGameRoom } from "@/server/game/handle-game-messages";

const alice = { id: "alice-id", name: "Alice" };
const bob = { id: "bob-id", name: "Bob" };

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function createServer() {
  const activeGames = createActiveGames(createTestAnnouncements());
  const rooms = new Map<string, Set<string>>();
  const clientSockets = { emit: vi.fn(), sockets: { adapter: { rooms } } };

  function connect(clientId: string, isInGame: boolean, hasMovedFromGame = false) {
    const handlers = new Map<string, (...details: unknown[]) => void>();
    const socketId = crypto.randomUUID();
    const socket = {
      handshake: { auth: { isInGame } },
      emit: vi.fn(),
      join: (room: string) => rooms.set(room, (rooms.get(room) ?? new Set()).add(socketId)),
      on: (name: string, handler: (...details: unknown[]) => void) => handlers.set(name, handler),
    };
    handleGameMessages(
      socket as unknown as ClientSocket,
      clientSockets as unknown as ClientSockets,
      clientId,
      activeGames,
      () => {},
      hasMovedFromGame,
    );
    function disconnect(): void {
      for (const [room, members] of rooms) {
        members.delete(socketId);
        if (members.size === 0) rooms.delete(room);
      }
      handlers.get("disconnect")!();
      vi.advanceTimersByTime(0);
    }
    return { socket, disconnect, rejoin: () => handlers.get("rejoinGame")!() };
  }

  function listMissingPlayers(): string[] {
    const { pause } = activeGames.findGameView(alice.id)!;
    return pause?.disconnectedPlayers.map(({ name }) => name) ?? [];
  }

  void activeGames.startGame("game-id", alice.id, [alice, bob], "latest");
  return { activeGames, rooms, connect, listMissingPlayers };
}

it("leaves whoever opens or refreshes the app in the lobby, with the game waiting until they rejoin", () => {
  const { rooms, connect, listMissingPlayers } = createServer();
  connect(alice.id, true);
  connect(bob.id, true).disconnect();
  expect(listMissingPlayers()).toEqual(["Bob"]);

  const { socket, rejoin } = connect(bob.id, false);
  expect(listMissingPlayers()).toEqual(["Bob"]);
  expect(rooms.has(nameInGameRoom(bob.id))).toBe(false);
  expect(socket.emit).toHaveBeenLastCalledWith("gameViewUpdated", null);
  expect(socket.emit).toHaveBeenCalledWith("gamesBeingPlayedUpdated", [
    { id: "game-id", creator: alice, players: [alice, bob] },
  ]);

  rejoin();
  expect(listMissingPlayers()).toEqual([]);
  expect(rooms.has(nameInGameRoom(bob.id))).toBe(true);
  expect(socket.emit).toHaveBeenLastCalledWith(
    "gameViewUpdated",
    expect.objectContaining({ playerId: bob.id }),
  );
});

it("goes straight back into the game after a lost connection", () => {
  const { connect, listMissingPlayers } = createServer();
  connect(alice.id, true);
  connect(bob.id, true).disconnect();
  connect(bob.id, true);
  expect(listMissingPlayers()).toEqual([]);
});

it("notices that somebody left the game even while they are in the lobby", () => {
  const { connect, listMissingPlayers } = createServer();
  connect(alice.id, true);
  const bobInGame = connect(bob.id, true);
  connect(bob.id, false);
  expect(listMissingPlayers()).toEqual([]);
  bobInGame.disconnect();
  expect(listMissingPlayers()).toEqual(["Bob"]);
});

it("takes a player out of their old game when they start another", () => {
  const { activeGames, connect } = createServer();
  connect(alice.id, true);
  void activeGames.startGame("other-game-id", bob.id, [bob], "latest");
  expect(activeGames.listGames().map(({ id, players }) => [id, players])).toEqual([
    ["game-id", [alice]],
    ["other-game-id", [bob]],
  ]);
  void activeGames.startGame("last-game-id", alice.id, [alice], "latest");
  expect(activeGames.listGames().map(({ id }) => id)).toEqual(["other-game-id", "last-game-id"]);
});

it("keeps the game going for a player who moves to another device", () => {
  const { connect, listMissingPlayers } = createServer();
  connect(alice.id, true);
  const phone = connect(bob.id, true);
  const computer = connect(bob.id, false, true);
  phone.disconnect();

  expect(listMissingPlayers()).toEqual([]);
  expect(computer.socket.emit).toHaveBeenCalledWith("gameViewUpdated", expect.anything());
});
