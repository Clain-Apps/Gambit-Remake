import { expect, it, vi } from "vitest";
import type { JourneyStepName } from "@/shared-types/player-journey/journey-steps";
import { buildJourneyReport } from "./build-journey-report";
import type { JourneyRecords, RecordedVisit } from "./journey-records";
import { createStepRecorder } from "./record-journey";

const visit = { id: "visit", screen: "phone", arrival: "invited", hook: null };

function createRecorder(identity: Record<string, unknown>) {
  const records = {
    startVisit: vi.fn(async () => {}),
    addStep: vi.fn(async () => {}),
  };
  const recorder = createStepRecorder(
    records as unknown as JourneyRecords,
    { playerId: "sam", isNewcomer: true },
    identity,
  );
  return { ...recorder, records };
}

it("records steps in the order they were taken", async () => {
  const { recordStep, records } = createRecorder({ visit, allowsRecording: true });
  recordStep("arrived");
  recordStep("first-bet", "medium");
  await vi.waitFor(() =>
    expect(records.addStep.mock.calls).toEqual([
      ["visit", "arrived", null],
      ["visit", "first-bet", "medium"],
    ]),
  );
  expect(records.startVisit).toHaveBeenCalledOnce();
});

it("records nothing of a player who says no, before or during a visit", async () => {
  const refused = createRecorder({ visit, allowsRecording: false });
  refused.recordStep("arrived");
  const changedMind = createRecorder({ visit, allowsRecording: true });
  changedMind.allowRecording(false);
  changedMind.recordStep("arrived");

  await Promise.resolve();
  expect(refused.records.startVisit).not.toHaveBeenCalled();
  expect(changedMind.records.startVisit).not.toHaveBeenCalled();
});

function recordVisit(
  playerId: string,
  isNewcomer: boolean,
  steps: [JourneyStepName, number, string?][],
): RecordedVisit {
  return {
    playerId,
    isNewcomer,
    screen: "phone",
    arrival: "invited",
    hook: "read-a-fighter",
    isInstalledApp: false,
    steps: steps.map(([step, seconds, detail]) => ({
      step,
      detail: detail ?? null,
      takenAt: new Date(seconds * 1000),
    })),
  };
}

it("reports how many newcomers reach each step, and how soon", () => {
  const report = buildJourneyReport(
    [
      recordVisit("sam", true, [
        ["arrived", 0],
        ["first-bet", 20],
      ]),
      recordVisit("kim", true, [["arrived", 0]]),
      recordVisit("frank", false, [["arrived", 0]]),
    ],
    90,
  );
  expect(report.everybody.visits).toBe(2);
  expect(report.everybody.steps.find(({ step }) => step === "first-bet")).toMatchObject({
    visits: 1,
    medianSeconds: 20,
  });
  expect(report.byHook.map(({ visits }) => visits)).toEqual([0, 2, 0]);
});

it("sorts people into kinds of players over all their visits", () => {
  const report = buildJourneyReport(
    [
      recordVisit("frank", false, [["game-finished", 0]]),
      recordVisit("frank", false, [
        ["game-finished", 0],
        ["game-finished", 1],
      ]),
      recordVisit("sam", true, [["first-bet", 0]]),
      recordVisit("kim", true, [["arrived", 0]]),
    ],
    90,
  );
  expect(report.kindsOfPlayers.map(({ count }) => count)).toEqual([1, 0, 1, 1]);
});
