import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WeekStage } from "@/shared-types/game/player-game-view";
import { createGame, type Game } from "./game";

// Vitest's fake timers leave these alone, so they go through the ones it does fake.
vi.mock("node:timers/promises", () => ({
  setTimeout: (milliseconds: number, value: unknown, { signal }: { signal: AbortSignal }) =>
    new Promise((resolve, reject) => {
      if (signal.aborted) reject(new Error("Stopped"));
      setTimeout(resolve, milliseconds, value);
      signal.addEventListener("abort", () => reject(new Error("Stopped")));
    }),
}));

const alice = { id: "alice-id", name: "Alice" };
const bob = { id: "bob-id", name: "Bob" };

function runWithEveryoneArrived(game: Game): Promise<void> {
  for (const { id } of [alice, bob]) game.arrive(id);
  return game.runUntilGameOver();
}

describe("game", () => {
  it("sends each player their own view", async () => {
    const sendGameView = vi.fn();
    const game = createGame(alice.id, [alice, bob], sendGameView, vi.fn(), () => false);
    game.stop();
    await game.runUntilGameOver();

    expect(sendGameView).toHaveBeenCalledWith(
      alice.id,
      expect.objectContaining({ playerId: alice.id }),
    );
    expect(sendGameView).toHaveBeenCalledWith(
      bob.id,
      expect.objectContaining({ playerId: bob.id }),
    );
  });

  it("only lets players ready up during the manager options stage", async () => {
    const game = createGame(alice.id, [alice, bob], vi.fn(), vi.fn(), () => false);
    game.setReady(bob.id, true, 1);
    expect(game.readGameView(bob.id).players[1].isReady).toBe(false);

    const gameOver = runWithEveryoneArrived(game);
    await vi.waitFor(() => expect(game.readGameView(bob.id).weekStage).toBe("manager-options"));
    game.setReady(bob.id, true, 1);
    expect(game.readGameView(bob.id).players[1].isReady).toBe(true);

    game.stop();
    await gameOver;
  });

  it("ignores a ready message meant for another week", async () => {
    const game = createGame(alice.id, [alice, bob], vi.fn(), vi.fn(), () => false);
    const gameOver = runWithEveryoneArrived(game);
    await vi.waitFor(() => expect(game.readGameView(bob.id).weekStage).toBe("manager-options"));
    game.setReady(bob.id, true, 0);
    expect(game.readGameView(bob.id).players[1].isReady).toBe(false);

    game.stop();
    await gameOver;
  });

  it("ends when it is stopped", async () => {
    const sendGameView = vi.fn();
    const game = createGame(alice.id, [alice, bob], sendGameView, vi.fn(), () => false);
    const gameOver = runWithEveryoneArrived(game);
    await vi.waitFor(() => expect(game.readGameView(bob.id).weekStage).toBe("manager-options"));

    game.stop();
    await gameOver;
    expect(sendGameView).toHaveBeenLastCalledWith(
      bob.id,
      expect.objectContaining({ weekStage: "game-over" }),
    );
  });

  describe("when a player loses their connection", () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    async function playUntil(game: Game, weekStage: WeekStage): Promise<void> {
      while (game.readGameView(alice.id).weekStage !== weekStage) {
        await vi.advanceTimersByTimeAsync(100);
      }
    }

    it("stops the clock, refuses decisions, and goes on once they are back", async () => {
      const game = createGame(alice.id, [alice, bob], vi.fn(), vi.fn(), () => false);
      const gameOver = runWithEveryoneArrived(game);
      await playUntil(game, "manager-options");
      game.disconnect(bob.id);
      const { managerOptionsSecondsRemaining: secondsRemaining } = game.readGameView(alice.id);

      await vi.advanceTimersByTimeAsync(60_000);
      game.setReady(alice.id, true, 1);
      const pausedView = game.readGameView(alice.id);
      expect(pausedView.managerOptionsSecondsRemaining).toBe(secondsRemaining);
      expect(pausedView.players[0].isReady).toBe(false);
      expect(pausedView.pause?.disconnectedPlayers).toEqual([bob]);

      game.reconnect(bob.id);
      await vi.advanceTimersByTimeAsync(5_000);
      const { pause, managerOptionsSecondsRemaining } = game.readGameView(alice.id);
      expect(pause).toBeNull();
      expect(secondsRemaining - managerOptionsSecondsRemaining).toBeGreaterThanOrEqual(4);
      expect(secondsRemaining - managerOptionsSecondsRemaining).toBeLessThanOrEqual(6);

      game.stop();
      await gameOver;
    });

    it("freezes a fight, and shows all of what is left of it afterwards", async () => {
      const game = createGame(alice.id, [alice, bob], vi.fn(), vi.fn(), () => false);
      const gameOver = runWithEveryoneArrived(game);
      await playUntil(game, "manager-options");
      for (const { id } of [alice, bob]) game.setReady(id, true, 1);
      await playUntil(game, "fight-day");
      await vi.advanceTimersByTimeAsync(4_500);

      game.disconnect(bob.id);
      const frozenFight = game.readGameView(alice.id).fight!;
      expect(frozenFight.isPaused).toBe(true);
      await vi.advanceTimersByTimeAsync(200_000);
      expect(game.readGameView(alice.id).fight).toEqual(frozenFight);

      game.reconnect(bob.id);
      const { recording, millisecondsSinceStart } = frozenFight;
      await vi.advanceTimersByTimeAsync(
        recording.durationMilliseconds - millisecondsSinceStart - 1,
      );
      expect(game.readGameView(alice.id).pastFights).toEqual([]);
      await vi.advanceTimersByTimeAsync(500);
      expect(game.readGameView(alice.id).pastFights).toHaveLength(1);

      game.stop();
      await gameOver;
    });

    it("goes on without them when the others vote for it", async () => {
      const game = createGame(alice.id, [alice, bob], vi.fn(), vi.fn(), () => false);
      const gameOver = runWithEveryoneArrived(game);
      await playUntil(game, "manager-options");
      game.disconnect(bob.id);
      game.voteToDrop(alice.id, bob.id, true);

      expect(game.hasPlayer(bob.id)).toBe(false);
      expect(game.readGameView(alice.id).pause).toBeNull();
      game.setReady(alice.id, true, 1);
      await vi.advanceTimersByTimeAsync(60_000);
      await gameOver;
      expect(game.readGameView(alice.id).victory).toMatchObject({ playerId: alice.id });
    });

    it("is not over when one of them comes back in time", async () => {
      const game = createGame(alice.id, [alice, bob], vi.fn(), vi.fn(), () => false);
      const gameOver = runWithEveryoneArrived(game);
      await playUntil(game, "manager-options");
      game.disconnect(alice.id);
      game.disconnect(bob.id);
      await vi.advanceTimersByTimeAsync(20_000);
      game.reconnect(alice.id);
      await vi.advanceTimersByTimeAsync(60_000);
      expect(game.readGameView(alice.id).weekStage).toBe("manager-options");

      game.stop();
      await gameOver;
    });
  });
});
