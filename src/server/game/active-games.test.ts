import { expect, it, vi } from "vitest";
import { createActiveGames } from "./active-games";
import { createTestAnnouncements } from "./game-for-tests";
import { gameSettings } from "./game-settings";

it("finds a player's game only while it is running, which is not long once everybody has left", async () => {
  vi.useFakeTimers();
  const alice = { id: "alice-id", name: "Alice" };
  const activeGames = createActiveGames(createTestAnnouncements());
  const gameOver = activeGames.startGame("game-id", alice.id, [alice], "latest");

  expect(activeGames.findGameView(alice.id)).toBeDefined();
  expect(activeGames.findGameView("bob-id")).toBeUndefined();

  expect(activeGames.listGames()).toEqual([{ id: "game-id", creator: alice, players: [alice] }]);
  expect(activeGames.findGameDisplayView("game-id")).toBeDefined();

  activeGames.disconnect(alice.id);
  await vi.advanceTimersByTimeAsync(gameSettings.abandonedGameSeconds * 1000 - 1);
  expect(activeGames.findGameView(alice.id)).toBeDefined();
  await vi.advanceTimersByTimeAsync(1);
  await gameOver;
  vi.useRealTimers();
  expect(activeGames.findGameView(alice.id)).toBeUndefined();
  expect(activeGames.findGameDisplayView("game-id")).toBeUndefined();
  expect(activeGames.listGames()).toEqual([]);
});
