import { describe, expect, it, vi } from "vitest";
import { kickInjuryRules } from "@/fight-simulation/land-strikes";
import { createPlayerGameView } from "../create-player-game-view";
import { gameSettings } from "../game-settings";
import { setUpGame } from "../game-setup/set-up-game";
import { publishFighterNews } from "../publish-news";
import { runManagerOptionsStage } from "./run-manager-options-stage";
import { runPreFightNewsStage } from "./run-pre-fight-news-stage";
import { runFightDayStage } from "./run-fight-day-stage";
import { runWeekLoop } from "./run-week-loop";

function createTestGame() {
  const players = [
    { id: "alice-id", name: "Alice" },
    { id: "bob-id", name: "Bob" },
  ];
  return setUpGame(players);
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

  it("shows everybody one newspaper after another, longer when there is more to read", async () => {
    const gameState = createTestGame();
    const [first, second] = gameState.fighters;
    publishFighterNews(gameState, "guarded-from-assault", first);
    publishFighterNews(gameState, "fighter-sick", second);
    publishFighterNews(gameState, "fighter-assaulted", first);
    const stageTools = createTestStageTools();
    const seen: (string | undefined)[] = [];
    stageTools.wait.mockImplementation(async () => {
      expect(gameState.weekStage).toBe("pre-fight-news");
      const views = ["alice-id", "bob-id"].map((id) => createPlayerGameView(gameState, id));
      expect(views[0].newspaper).toEqual(views[1].newspaper);
      seen.push(views[0].newspaper?.headline);
    });
    await runPreFightNewsStage(gameState, stageTools);

    expect(seen).toEqual([`${first.name} attacked`, `${second.name} falls ill`]);
    const { newspaperSeconds, secondsPerFurtherReport } = gameSettings;
    expect(stageTools.wait.mock.calls).toEqual([
      [newspaperSeconds + secondsPerFurtherReport],
      [newspaperSeconds],
    ]);
    expect(gameState.newspaperOnShow).toBeNull();
  });

  it("shows the fight before anybody learns the result or is paid", async () => {
    const gameState = createTestGame();
    gameState.weekFighters = gameState.fighters.slice(0, 2);
    const stageTools = createTestStageTools();
    stageTools.wait.mockImplementationOnce(async () => {
      const view = createPlayerGameView(gameState, "alice-id");
      expect(view.fight?.recording.fighters).toHaveLength(2);
      expect(view.fight?.millisecondsSinceStart).toBeLessThan(0);
      expect(view.pastFights).toEqual([]);
      expect(view.office.activity).toEqual([]);
    });
    await runFightDayStage(gameState, stageTools);

    expect(stageTools.wait).toHaveBeenCalledTimes(2);
    expect(gameState.pastFights).toHaveLength(1);
    expect(createPlayerGameView(gameState, "alice-id").fight).toBeNull();
  });

  it("lets a fighter's strength and condition decide who usually wins", async () => {
    let wins = 0;
    for (let fight = 0; fight < 20; fight += 1) {
      const gameState = createTestGame();
      const [strong, weak] = gameState.fighters;
      Object.assign(strong, { strength: 8, fitness: 6, intelligence: 8, aggression: 4 });
      Object.assign(weak, { strength: 1, fitness: 1, intelligence: 1, aggression: 1 });
      weak.condition.isInjured = true;
      gameState.weekFighters = [weak, strong];
      await runFightDayStage(gameState, createTestStageTools());
      if (gameState.pastFights[0].winner?.id === strong.id) wins += 1;
    }
    expect(wins).toBeGreaterThan(14);
  });

  it("keeps an injury picked up in the fight, and nobody else is hurt by it", async () => {
    const usualChance = kickInjuryRules.chance;
    kickInjuryRules.chance = 1;
    let injuredCount = 0;
    // A fight can end without a kick landing, so it is tried until one does.
    for (let fight = 0; fight < 30 && injuredCount === 0; fight += 1) {
      const gameState = createTestGame();
      const fighters = gameState.fighters.slice(0, 2);
      gameState.weekFighters = fighters;
      const stageTools = createTestStageTools();
      const hurtIds: string[] = [];
      stageTools.wait.mockImplementationOnce(async () => {
        const events = gameState.fight?.recording.events ?? [];
        hurtIds.push(...events.filter(({ kind }) => kind === "injured").map((e) => e.fighterId));
      });
      await runFightDayStage(gameState, stageTools);
      const injured = fighters.filter(
        ({ injuredUntilWeek }) => injuredUntilWeek === gameState.weekNumber + 2,
      );
      expect(injured.map(({ id }) => id).toSorted()).toEqual(hurtIds.toSorted());
      injuredCount = injured.length;
    }
    kickInjuryRules.chance = usualChance;
    expect(injuredCount).toBeGreaterThan(0);
  });

  it.each([
    ["teaches everybody in it a point of skill when they are lucky", 0.09, 1],
    ["usually teaches nobody anything", 0.11, 0],
  ])("%s, and only tells their own manager", async (_, roll, pointsGained) => {
    const gameState = createTestGame();
    const [owned, free] = gameState.fighters;
    const [manager, rival] = gameState.managers;
    owned.managerId = manager.id;
    gameState.weekFighters = [owned, free];
    const before = [owned.skill, free.skill];
    const random = vi.spyOn(Math, "random").mockReturnValue(roll);
    await runFightDayStage(gameState, createTestStageTools());
    random.mockRestore();

    expect([owned.skill - before[0], free.skill - before[1]]).toEqual([pointsGained, pointsGained]);
    function countLessons({ activity }: typeof manager): number {
      return activity.filter(({ subject }) => subject === `${owned.name} more skilled`).length;
    }
    expect([countLessons(manager), countLessons(rival)]).toEqual([pointsGained, 0]);
  });

  it("is a draw when every fighter has died", async () => {
    const gameState = createTestGame();
    gameState.weekFighters = gameState.fighters.slice(0, 2);
    for (const fighter of gameState.weekFighters) fighter.isDead = true;
    await runFightDayStage(gameState, createTestStageTools());
    expect(gameState.pastFights[0].winner).toBeNull();
  });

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

  it("advances one week at a time for as long as nobody wins, with different fighters in every fight", async () => {
    const gameState = createTestGame();
    const stageTools = createTestStageTools();
    stageTools.wait.mockImplementation(async () => {
      if (gameState.weekNumber > 40) throw new Error("Stopped");
    });
    await expect(runWeekLoop(gameState, stageTools)).rejects.toThrow("Stopped");

    const expectedWeekNumbers = Array.from({ length: 40 }, (_, index) => index + 1);
    expect(gameState.pastFights.map((pastFight) => pastFight.weekNumber)).toEqual(
      expectedWeekNumbers,
    );
    for (const { fighters } of gameState.pastFights) {
      expect([2, 3, 4, 8]).toContain(fighters.length);
      expect(new Set(fighters.map((fighter) => fighter.id)).size).toBe(fighters.length);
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
