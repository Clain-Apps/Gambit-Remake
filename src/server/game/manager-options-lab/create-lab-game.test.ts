import { expect, test, vi } from "vitest";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { LabState } from "@/shared-types/manager-options-lab/lab-messages";
import { createLabGame } from "./create-lab-game";

async function startLab() {
  let latest: { gameView: PlayerGameView; labState: LabState } | undefined;
  const labGame = createLabGame(1, (gameView, labState) => {
    latest = { gameView, labState };
  });
  // The first week starts once the game has set it up.
  await vi.waitFor(() => expect(latest).toBeDefined());
  return { labGame, read: () => latest! };
}

test("the opponent is already ready, so an instant week needs only one manager's ready", async () => {
  const { labGame, read } = await startLab();
  expect(read().gameView.players.map(({ isReady }) => isReady)).toEqual([false, true]);

  labGame.setInstant(true);
  labGame.setReady(true, 1);

  await vi.waitFor(() => expect(read().gameView.weekNumber).toBe(2), { timeout: 4000 });
  expect(read().gameView.weekStage).toBe("manager-options");
  expect(read().labState.lastFight).toContain("Week 1");
  labGame.stop();
});

test("moving to another week keeps a lawsuit as far off as it was", async () => {
  const { labGame, read } = await startLab();
  const [you, opponent] = read().labState.managers;

  labGame.edit({
    kind: "add-lawsuit",
    prosecutorId: opponent.id,
    accusedId: you.id,
    weeksUntilTrial: 2,
  });
  labGame.edit({ kind: "set-week", weekNumber: 10 });

  expect(read().gameView.weekNumber).toBe(10);
  expect(read().gameView.office.lawsuits[0].trialWeek).toBe(12);
  labGame.stop();
});

test("a fighter given to the manager with an injury shows as theirs and injured", async () => {
  const { labGame, read } = await startLab();
  const [you] = read().labState.managers;
  const [{ id: fighterId }] = read().labState.fighters;

  labGame.edit({ kind: "set-fighter-manager", fighterId, managerId: you.id });
  labGame.edit({ kind: "set-fighter", fighterId, field: "weeksInjured", value: 2 });

  expect(read().gameView.office.fighters.find(({ id }) => id === fighterId)).toMatchObject({
    isYours: true,
    shape: { injuredUntilWeek: 2 },
  });
  labGame.stop();
});
