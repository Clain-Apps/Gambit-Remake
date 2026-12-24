import { expect, it, vi } from "vitest";
import { createActiveGames } from "./active-games";

it("finds a player's game only while it is running", async () => {
  const alice = { id: "alice-id", name: "Alice" };
  const activeGames = createActiveGames(vi.fn(), vi.fn());
  const gameOver = activeGames.startGame("game-id", alice.id, [alice]);

  expect(activeGames.findGameView(alice.id)).toBeDefined();
  expect(activeGames.findGameView("bob-id")).toBeUndefined();

  expect(activeGames.listGames()).toEqual([{ id: "game-id", creator: alice, players: [alice] }]);
  expect(activeGames.findGameDisplayView("game-id")).toBeDefined();

  activeGames.stopGame(alice.id);
  await gameOver;
  expect(activeGames.findGameView(alice.id)).toBeUndefined();
  expect(activeGames.findGameDisplayView("game-id")).toBeUndefined();
  expect(activeGames.listGames()).toEqual([]);
});
