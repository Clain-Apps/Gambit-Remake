import { describe, expect, it, vi } from "vitest";
import { createGame, type Game } from "./game";

const alice = { id: "alice-id", name: "Alice" };
const bob = { id: "bob-id", name: "Bob" };

function runWithEveryoneArrived(game: Game): Promise<void> {
  for (const { id } of [alice, bob]) game.arrive(id);
  return game.runUntilGameOver();
}

describe("game", () => {
  it("sends each player their own view", async () => {
    const sendGameView = vi.fn();
    const game = createGame(alice.id, [alice, bob], sendGameView, vi.fn());
    game.stop(alice.id);
    await game.runUntilGameOver();

    expect(sendGameView).toHaveBeenCalledWith(alice.id, expect.objectContaining({ isHost: true }));
    expect(sendGameView).toHaveBeenCalledWith(bob.id, expect.objectContaining({ isHost: false }));
  });

  it("only lets players ready up during the manager options stage", async () => {
    const game = createGame(alice.id, [alice, bob], vi.fn(), vi.fn());
    game.setReady(bob.id, true, 1);
    expect(game.readGameView(bob.id).players[1].isReady).toBe(false);

    const gameOver = runWithEveryoneArrived(game);
    await vi.waitFor(() => expect(game.readGameView(bob.id).weekStage).toBe("manager-options"));
    game.setReady(bob.id, true, 1);
    expect(game.readGameView(bob.id).players[1].isReady).toBe(true);

    game.stop(alice.id);
    await gameOver;
  });

  it("ignores a ready message meant for another week", async () => {
    const game = createGame(alice.id, [alice, bob], vi.fn(), vi.fn());
    const gameOver = runWithEveryoneArrived(game);
    await vi.waitFor(() => expect(game.readGameView(bob.id).weekStage).toBe("manager-options"));
    game.setReady(bob.id, true, 0);
    expect(game.readGameView(bob.id).players[1].isReady).toBe(false);

    game.stop(alice.id);
    await gameOver;
  });

  it("lets only the host stop the game", async () => {
    const sendGameView = vi.fn();
    const game = createGame(alice.id, [alice, bob], sendGameView, vi.fn());
    const gameOver = runWithEveryoneArrived(game);
    await vi.waitFor(() => expect(game.readGameView(bob.id).weekStage).toBe("manager-options"));

    game.stop(bob.id);
    // A wrongly accepted stop would end the game well before this short pause is over.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(game.readGameView(bob.id).weekStage).toBe("manager-options");

    game.stop(alice.id);
    await gameOver;
    expect(sendGameView).toHaveBeenLastCalledWith(
      bob.id,
      expect.objectContaining({ weekStage: "game-over" }),
    );
  });
});
