import { expect, it, vi } from "vitest";
import { createActiveGames } from "./active-games";

it("lets only the host stop a running game", async () => {
  const alice = { id: "alice-id", name: "Alice" };
  const bob = { id: "bob-id", name: "Bob" };
  const activeGames = createActiveGames();
  const broadcastGameState = vi.fn();
  const gameOver = activeGames.startGame(
    { id: "game-id", creator: alice, players: [alice, bob] },
    broadcastGameState,
  );

  activeGames.stopGame(bob.id);
  // A wrongly accepted stop would end the game well before this short pause is over.
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(activeGames.findGameState(bob.id)?.weekStage).toBe("manager-options");

  activeGames.stopGame(alice.id);
  await gameOver;
  expect(broadcastGameState).toHaveBeenLastCalledWith(
    expect.objectContaining({ weekStage: "game-over" }),
  );
  expect(activeGames.findGameState(alice.id)).toBeUndefined();
});
