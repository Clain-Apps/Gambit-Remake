import { expect, it } from "vitest";
import { createGameDisplayView } from "./create-game-display-view";
import { aliceId, bobId, createTestGame } from "./game-for-tests";

it("shows the next fight, the job seekers, the managers and the time left", () => {
  const { gameState, alice } = createTestGame();
  gameState.managerOptionsSecondsRemaining = 61;
  alice.isReady = true;

  const view = createGameDisplayView(gameState);
  if (view.weekStage !== "manager-options") throw new Error("Expected the manager options.");
  const { nextFight, jobSeekers, managers, secondsRemaining } = view.board;
  expect(nextFight.map(({ name }) => name)).toEqual(["Robert", "Seth"]);
  expect(jobSeekers.map(({ id }) => id)).toEqual(gameState.jobSeekers.map(({ id }) => id));
  expect(managers).toEqual([
    { id: aliceId, name: "Alice", portrait: alice.portrait, isReady: true },
    { id: bobId, name: "Bob", portrait: gameState.managers[1].portrait, isReady: false },
  ]);
  expect(secondsRemaining).toBe(61);
});
