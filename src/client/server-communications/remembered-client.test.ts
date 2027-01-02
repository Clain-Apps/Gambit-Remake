import { afterEach, expect, it, vi } from "vitest";
import {
  readRememberedClient,
  rememberPlayerName,
  rememberManager,
  switchPlayer,
} from "./remembered-client";
import {
  becomeGameDisplay,
  readGameDisplayIdentity,
  rememberWatchedGame,
  stopBeingGameDisplay,
} from "./remembered-display";

function storage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  };
}
function openBrowser() {
  vi.stubGlobal("localStorage", storage());
  vi.stubGlobal("sessionStorage", storage());
  vi.stubGlobal("window", {
    location: { pathname: "/", reload: vi.fn() },
    matchMedia: () => ({ matches: false }),
  });
}
afterEach(() => vi.unstubAllGlobals());

it("isolates a second player even with the same name and restores the original on return", () => {
  openBrowser();
  rememberPlayerName("Sam");
  rememberManager("manager-02");
  const original = readRememberedClient();
  switchPlayer();
  const visitor = readRememberedClient();
  expect(visitor.secretKey).not.toBe(original.secretKey);
  expect(visitor.playerName).toBeUndefined();
  expect(visitor.manager).toBeUndefined();
  expect(visitor.visit.id).not.toBe(original.visit.id);
  rememberPlayerName("Sam");
  rememberManager("manager-03");
  expect(readRememberedClient().secretKey).toBe(visitor.secretKey);
  switchPlayer();
  expect(readRememberedClient()).toMatchObject({
    secretKey: original.secretKey,
    playerName: "Sam",
    manager: "manager-02",
  });
});
it("opens a display in the lobby without a player or previously watched game", () => {
  openBrowser();
  rememberPlayerName("Sam");
  rememberWatchedGame("previous");
  becomeGameDisplay();
  expect(readGameDisplayIdentity()).toEqual({ isGameDisplay: true, watchedGameId: undefined });
  stopBeingGameDisplay();
  expect(readRememberedClient().playerName).toBe("Sam");
});
