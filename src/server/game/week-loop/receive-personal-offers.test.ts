import { afterEach, expect, it, vi } from "vitest";
import { createTestGame, decide, hireForTest, readMessages } from "../game-for-tests";
import type { GameState } from "../game-state";
import { receivePersonalOffers } from "./receive-personal-offers";
import { runEndOfWeekUpdates } from "./run-end-of-week-updates";
import { setUpNewWeek } from "./set-up-new-week";

afterEach(() => {
  vi.restoreAllMocks();
});

function countPeopleCalled(gameState: GameState, id: string): number {
  return [
    ...gameState.professionals,
    ...gameState.jobSeekers,
    ...gameState.managers.flatMap(({ employees, personalOffers }) => [
      ...employees,
      ...personalOffers.filter(({ isStaying }) => !isStaying),
    ]),
  ].filter((person) => person.id === id).length;
}

it("lets an employee in their final week ask to stay, and keeps them once accepted", () => {
  const { gameState, alice, bob } = createTestGame();
  hireForTest(alice, "Larry", "Lawyer");
  alice.employees[0].contract = { weeklyPay: 10, weeksRemaining: 0 };
  vi.spyOn(Math, "random").mockReturnValue(0);
  receivePersonalOffers(gameState);
  expect(alice.personalOffers).toMatchObject([{ id: "larry-id", isStaying: true }]);
  expect(bob.personalOffers).toEqual([]);

  const decision = { kind: "accept-personal-offer", professionalId: "larry-id" } as const;
  expect(decide(gameState, bob, decision).isAccepted).toBe(false);
  expect(decide(gameState, alice, decision).isAccepted).toBe(true);
  expect(decide(gameState, alice, decision).isAccepted).toBe(false);
  expect(alice.actionPoints).toBe(3);
  runEndOfWeekUpdates(gameState);
  expect(alice.employees.map(({ name }) => name)).toEqual(["Larry"]);
});

it("does not always happen, and then the employee leaves", () => {
  const { gameState, alice } = createTestGame();
  hireForTest(alice, "Larry", "Lawyer");
  alice.employees[0].contract = { weeklyPay: 10, weeksRemaining: 0 };
  vi.spyOn(Math, "random").mockReturnValue(0.9);
  receivePersonalOffers(gameState);
  expect(alice.personalOffers).toEqual([]);
  runEndOfWeekUpdates(gameState);
  expect(alice.employees).toEqual([]);
});

it("brings somebody back to a former manager only, without advertising", () => {
  const { gameState, alice } = createTestGame();
  hireForTest(alice, "Larry", "Lawyer");
  alice.employees[0].contract = { weeklyPay: 10, weeksRemaining: 0 };
  runEndOfWeekUpdates(gameState);
  vi.spyOn(Math, "random").mockReturnValue(0);
  receivePersonalOffers(gameState);
  expect(alice.personalOffers).toMatchObject([{ id: "larry-id", isStaying: false }]);
  expect(readMessages(alice)).toContain("Larry used to work for you");
  expect(countPeopleCalled(gameState, "larry-id")).toBe(1);

  decide(gameState, alice, { kind: "accept-personal-offer", professionalId: "larry-id" });
  expect(alice.employees).toMatchObject([{ id: "larry-id", actionPoints: 0 }]);
  expect(countPeopleCalled(gameState, "larry-id")).toBe(1);
});

it("never loses or copies anybody over many weeks", () => {
  const { gameState, alice } = createTestGame();
  hireForTest(alice, "Larry", "Lawyer");
  alice.employees[0].contract = { weeklyPay: 10, weeksRemaining: 1 };
  for (let week = 0; week < 60; week += 1) {
    runEndOfWeekUpdates(gameState);
    setUpNewWeek(gameState);
    expect(countPeopleCalled(gameState, "larry-id")).toBe(1);
  }
});
