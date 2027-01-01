import { expect, it, vi } from "vitest";
import { createActivePages } from "./active-pages";
import type { ClientSocket, ClientSockets } from "./client-socket";

function createServer() {
  const activePages = createActivePages();
  const rooms = new Map<string, Set<string>>();
  const sockets = new Map<string, unknown>();
  const clientSockets = { sockets: { adapter: { rooms }, sockets } } as unknown as ClientSockets;

  function open(pageId: string) {
    const id = crypto.randomUUID();
    const ownRooms = new Set<string>();
    const goneHandlers: (() => void)[] = [];
    function leave(room: string): void {
      ownRooms.delete(room);
      rooms.get(room)?.delete(id);
      if (rooms.get(room)?.size === 0) rooms.delete(room);
    }
    const socket = {
      id,
      rooms: ownRooms,
      handshake: { auth: { pageId } },
      emit: vi.fn(),
      join(room: string) {
        ownRooms.add(room);
        rooms.set(room, (rooms.get(room) ?? new Set()).add(id));
      },
      leave,
      on: (_message: string, handler: () => void) => goneHandlers.push(handler),
      disconnect: vi.fn(() => {
        for (const room of [...ownRooms]) leave(room);
        for (const handler of goneHandlers) handler();
      }),
    };
    sockets.set(id, socket);
    const clientSocket = socket as unknown as ClientSocket;
    return {
      socket,
      claim: () => activePages.claim(clientSocket, clientSockets, "frank"),
      release: () => activePages.release(clientSocket, clientSockets, "frank"),
    };
  }
  return { open };
}

it("moves a player to the device they opened last, and tells the one before", () => {
  const { open } = createServer();
  const phone = open("phone-page");
  const computer = open("computer-page");
  expect(phone.claim()).toBe("already-theirs");
  expect(computer.claim()).toBe("moved-here");
  expect(phone.socket.emit).toHaveBeenCalledWith("playingElsewhere");
  expect(phone.socket.disconnect).toHaveBeenCalled();
  expect(computer.socket.disconnect).not.toHaveBeenCalled();
});

it("does not let a page that was left take the player back by reconnecting", () => {
  const { open } = createServer();
  open("phone-page").claim();
  open("computer-page").claim();
  expect(open("phone-page").claim()).toBe("refused");
  // Opening Gambit again on the phone makes a new page.
  expect(open("new-phone-page").claim()).toBe("moved-here");
});

it("lets a page that was left carry on once the other has closed", () => {
  const { open } = createServer();
  open("phone-page").claim();
  const computer = open("computer-page");
  computer.claim();
  computer.socket.disconnect();
  expect(open("phone-page").claim()).toBe("already-theirs");
});

it("leaves a page alone that is no longer playing as them", () => {
  const { open } = createServer();
  const computer = open("computer-page");
  computer.claim();
  computer.release();
  open("phone-page").claim();
  expect(computer.socket.emit).not.toHaveBeenCalled();
});
