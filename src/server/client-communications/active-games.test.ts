import { expect, it, vi } from "vitest";
import { createActiveGames } from "./active-games";

it("finds a player's game only while it is running", async () => {
  const alice = { id: "alice-id", name: "Alice" };
  const activeGames = createActiveGames();
  const gameOver = activeGames.startGame(
    { id: "game-id", creator: alice, players: [alice] },
    vi.fn(),
  );

  expect(activeGames.findGameView(alice.id)).toBeDefined();
  expect(activeGames.findGameView("bob-id")).toBeUndefined();

  activeGames.stopGame(alice.id);
  await gameOver;
  expect(activeGames.findGameView(alice.id)).toBeUndefined();
});
