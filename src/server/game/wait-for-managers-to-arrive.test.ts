import { expect, it, vi } from "vitest";
import { createTestGame } from "./game-for-tests";
import { gameSettings } from "./game-settings";
import { waitForManagersToArrive } from "./wait-for-managers-to-arrive";

it("starts at once when everybody has already arrived", async () => {
  const { gameState } = createTestGame();
  for (const manager of gameState.managers) manager.hasArrived = true;
  const wait = vi.fn(async () => {});
  await waitForManagersToArrive(gameState, { wait, announceGameState: vi.fn() });
  expect(wait).not.toHaveBeenCalled();
});

it("waits for the last manager, and no longer", async () => {
  const { gameState, alice, bob } = createTestGame();
  alice.hasArrived = true;
  const wait = vi.fn(async () => {
    if (wait.mock.calls.length === 3) bob.hasArrived = true;
  });
  await waitForManagersToArrive(gameState, { wait, announceGameState: vi.fn() });
  expect(gameState.weekStage).toBe("managers-arriving");
  expect(wait).toHaveBeenCalledTimes(3);
});

it("gives up on a manager who never arrives", async () => {
  const { gameState } = createTestGame();
  const wait = vi.fn<(seconds: number) => Promise<void>>(async () => {});
  await waitForManagersToArrive(gameState, { wait, announceGameState: vi.fn() });
  const secondsWaited = wait.mock.calls.reduce((total, [seconds]) => total + seconds, 0);
  expect(secondsWaited).toBe(gameSettings.maximumArrivalSeconds);
});
