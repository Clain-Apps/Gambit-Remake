import { describe, expect, it, vi } from "vitest";
import { gameSettings } from "../game-settings";
import { setUpGame } from "../game-setup/set-up-game";
import { runManagerOptionsStage } from "./run-manager-options-stage";
import { runPreFightNewsStage } from "./run-pre-fight-news-stage";
import { runFightDayStage } from "./run-fight-day-stage";
import { runWeekLoop } from "./run-week-loop";

function createTestGame() {
  const players = [
    { id: "alice-id", name: "Alice" },
    { id: "bob-id", name: "Bob" },
  ];
  return setUpGame("alice-id", players);
}

function createTestStageTools() {
  return { wait: vi.fn(async () => {}), announceGameState: vi.fn() };
}

describe("week loop", () => {
  it("skips the pre-fight news stage when there is no news", async () => {
    const gameState = createTestGame();
    const stageTools = createTestStageTools();
    await runPreFightNewsStage(gameState, stageTools);

    expect(gameState.weekStage).not.toBe("pre-fight-news");
    expect(stageTools.wait).not.toHaveBeenCalled();
  });

  it("shows the pre-fight news stage when there is news", async () => {
    const gameState = {
      ...createTestGame(),
      preFightNews: [{ id: "news-1", headline: "Headline", message: "Message" }],
    };
    const stageTools = createTestStageTools();
    await runPreFightNewsStage(gameState, stageTools);

    expect(gameState.weekStage).toBe("pre-fight-news");
    expect(stageTools.wait).toHaveBeenCalledOnce();
  });

  it.each([
    { randomValue: 0.1, winnerIndex: 0 },
    { randomValue: 0.9, winnerIndex: 1 },
  ])(
    "can pick fighter $winnerIndex of the week as winner",
    async ({ randomValue, winnerIndex }) => {
      const gameState = createTestGame();
      gameState.weekFighters = gameState.fighters.slice(0, 2);
      const random = vi.spyOn(Math, "random").mockReturnValue(randomValue);
      await runFightDayStage(gameState, createTestStageTools());
      random.mockRestore();

      expect(gameState.pastFights[0].winner?.id).toBe(gameState.weekFighters[winnerIndex].id);
    },
  );

  it("ends the manager options stage once every player is ready", async () => {
    const gameState = createTestGame();
    const stageTools = createTestStageTools();
    stageTools.wait.mockImplementation(async () => {
      const secondsPassed = stageTools.wait.mock.calls.length;
      if (secondsPassed === 1) gameState.managers[0].isReady = true;
      if (secondsPassed === 3) gameState.managers[1].isReady = true;
    });
    await runManagerOptionsStage(gameState, stageTools);

    expect(stageTools.wait).toHaveBeenCalledTimes(3);
  });

  it("ends the manager options stage when the timer runs out", async () => {
    const gameState = createTestGame();
    const stageTools = createTestStageTools();
    await runManagerOptionsStage(gameState, stageTools);

    expect(gameState.managerOptionsSecondsRemaining).toBe(0);
    expect(stageTools.wait).toHaveBeenCalledTimes(gameSettings.managerOptionsSeconds);
  });

  it("does not wait for a manager who has given up", async () => {
    const gameState = createTestGame();
    gameState.managers[0].hasGivenUp = true;
    gameState.managers[1].hasGivenUp = true;
    const stageTools = createTestStageTools();
    await runManagerOptionsStage(gameState, stageTools);

    expect(stageTools.wait).not.toHaveBeenCalled();
  });

  it("advances one week at a time up to the maximum, with two different fighters", async () => {
    const gameState = createTestGame();
    await runWeekLoop(gameState, createTestStageTools());

    const expectedWeekNumbers = Array.from(
      { length: gameSettings.maximumWeekNumber },
      (_, index) => index + 1,
    );
    expect(gameState.pastFights.map((pastFight) => pastFight.weekNumber)).toEqual(
      expectedWeekNumbers,
    );
    for (const { fighters } of gameState.pastFights) {
      expect(new Set(fighters.map((fighter) => fighter.id)).size).toBe(2);
    }
  });

  it("starts the manager options stage with a full timer and nobody ready", async () => {
    const gameState = createTestGame();
    for (const manager of gameState.managers) manager.isReady = true;
    gameState.managerOptionsSecondsRemaining = 4;
    const stageTools = createTestStageTools();
    stageTools.announceGameState.mockImplementationOnce(() => {
      expect(gameState.managers.some((manager) => manager.isReady)).toBe(false);
      expect(gameState.managerOptionsSecondsRemaining).toBe(gameSettings.managerOptionsSeconds);
    });
    await runManagerOptionsStage(gameState, stageTools);

    expect(stageTools.announceGameState).toHaveBeenCalled();
  });
});
