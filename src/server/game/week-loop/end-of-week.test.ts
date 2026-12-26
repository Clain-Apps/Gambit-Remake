import { describe, expect, it, vi } from "vitest";
import {
  createTestGame,
  decide,
  giveOrder,
  hireForTest,
  readMessages,
  signFighterForTest,
} from "../game-for-tests";
import { resolveWaitingOrders } from "../manager-and-employee-abilities/resolve-orders";
import { declareDefaultVictory } from "./declare-default-victory";
import { resolveOrdersAtEndOfWeek } from "./resolve-orders-stages";
import { runEndOfWeekUpdates } from "./run-end-of-week-updates";
import { runFightDayStage } from "./run-fight-day-stage";
import { runWeekLoop } from "./run-week-loop";
import { updatePublicityAfterFight } from "./update-publicity";
import { setUpNewWeek } from "./set-up-new-week";

it("publicity fades by 1 after every 4 weeks without a promotion", () => {
  const { gameState, alice } = createTestGame();
  const [, seth] = gameState.weekFighters;
  signFighterForTest(alice, seth);
  seth.contract = { weeklyPay: 10, weeksRemaining: 8 };
  const performerId = hireForTest(alice, "Paul", "Promoter", 3);
  giveOrder(gameState, alice, "promote-fighter", { performerId, targetId: "seth-id" });
  resolveWaitingOrders(gameState, "before-fight");

  const publicityAfterWeek: number[] = [];
  for (let week = 1; week <= 9; week += 1) {
    gameState.weekNumber = week;
    runEndOfWeekUpdates(gameState);
    publicityAfterWeek.push(seth.publicity);
  }
  expect(publicityAfterWeek).toEqual([3, 3, 3, 3, 2, 2, 2, 2, 1]);
  expect(readMessages(alice)).toContain("their publicity went down by 1, to 2");
});

it("losing a fight costs fame, and winning does not", () => {
  const { gameState } = createTestGame();
  const [robert, seth] = gameState.weekFighters;
  robert.publicity = 2;
  seth.publicity = 3;
  updatePublicityAfterFight(gameState, [robert, seth], seth);
  expect([robert.publicity, seth.publicity]).toEqual([1, 3]);
  updatePublicityAfterFight(gameState, [robert, seth], null);
  expect([robert.publicity, seth.publicity]).toEqual([1, 3]);
});

describe("contracts", () => {
  it("give as many weeks of work, and take as many payments, as were agreed", () => {
    const { gameState, alice } = createTestGame();
    gameState.jobSeekers = [
      {
        kind: "professional",
        id: "larry-id",
        name: "Larry",
        portrait: null,
        profession: "Lawyer",
        skill: 1,
        requestedContract: { weeklyPay: 20, numberOfWeeks: 2 },
      },
    ];
    giveOrder(gameState, alice, "offer-contract", { targetId: "larry-id", weeklyPay: 20 });

    const weeksWorked: boolean[] = [];
    for (let week = 2; week <= 5; week += 1) {
      resolveOrdersAtEndOfWeek(gameState);
      runEndOfWeekUpdates(gameState);
      setUpNewWeek(gameState);
      weeksWorked.push(alice.employees.length === 1);
    }
    expect(weeksWorked).toEqual([true, true, false, false]);
    expect(alice.money).toBe(750 - 2 * 20);
    // Nobody is lost or duplicated on the way back.
    const ids = [...gameState.professionals, ...gameState.jobSeekers, ...alice.personalOffers].map(
      ({ id }) => id,
    );
    expect(ids.filter((id) => id === "larry-id")).toHaveLength(1);
  });

  it("raise the alarm only for a fighter, because an employee has to ask to stay", () => {
    const { gameState, alice } = createTestGame();
    const [, seth] = gameState.weekFighters;
    signFighterForTest(alice, seth);
    seth.contract = { weeklyPay: 10, weeksRemaining: 1 };
    hireForTest(alice, "Larry", "Lawyer");
    alice.employees[0].contract = { weeklyPay: 10, weeksRemaining: 1 };
    runEndOfWeekUpdates(gameState);
    expect(readMessages(alice)).toContain("Next week is the last for Lawyer Larry");
    const alarms = alice.activity.filter(({ alert }) => alert === "contract-ending");
    expect(alarms.map(({ subject }) => subject)).toEqual(["Seth: final week"]);
  });

  it("let a fighter in their final week be signed again, and otherwise let them go", () => {
    const { gameState, alice } = createTestGame();
    const [robert, seth] = gameState.weekFighters;
    for (const fighter of [robert, seth]) {
      signFighterForTest(alice, fighter);
      fighter.contract = { weeklyPay: 10, weeksRemaining: 1 };
    }
    runEndOfWeekUpdates(gameState);
    expect(readMessages(alice)).toContain("Next week is the last for your fighter Seth");
    setUpNewWeek(gameState);
    gameState.weekStage = "manager-options";

    const weeklyPay = seth.requestedContract?.weeklyPay ?? 0;
    const offer = { targetId: "seth-id", weeklyPay };
    expect(giveOrder(gameState, alice, "offer-contract", offer).isAccepted).toBe(true);
    resolveOrdersAtEndOfWeek(gameState);
    runEndOfWeekUpdates(gameState);

    expect(seth.managerId).toBe(alice.id);
    expect(seth.contract?.weeksRemaining).toBeGreaterThanOrEqual(6);
    expect(robert.managerId).toBeNull();
    expect(alice.fighterFacts.get("robert-id")?.strength?.value).toBe(robert.strength);
  });
});

describe("the loan shark", () => {
  it("excuses the first week, warns in the second, and hurts a fighter in the third", () => {
    const { gameState, alice } = createTestGame();
    const seth = gameState.weekFighters[1];
    signFighterForTest(alice, seth);
    Object.assign(seth, { strength: 5, fitness: 5, intelligence: 5 });
    decide(gameState, alice, { kind: "borrow-money", amount: 100 });

    runEndOfWeekUpdates(gameState);
    expect(alice.loan).toMatchObject({ debt: 110, weeksOverdue: 0, isNew: false });
    runEndOfWeekUpdates(gameState);
    expect(alice.loan).toMatchObject({ debt: 121, weeksOverdue: 1 });
    expect(seth.strength + seth.fitness + seth.intelligence).toBe(15);
    runEndOfWeekUpdates(gameState);
    expect(alice.loan).toMatchObject({ debt: 133, weeksOverdue: 2 });
    expect(seth.strength + seth.fitness + seth.intelligence).toBe(13);
  });

  it("changes the body of the fighter he hurts", () => {
    const { gameState, alice } = createTestGame();
    const seth = gameState.weekFighters[1];
    signFighterForTest(alice, seth);
    // Strength is the only thing he can take.
    Object.assign(seth, { strength: 5, fitness: 0, intelligence: 0 });
    decide(gameState, alice, { kind: "borrow-money", amount: 100 });

    for (let week = 1; week <= 3; week += 1) runEndOfWeekUpdates(gameState);
    expect(seth.strength).toBe(3);
    expect(seth.portrait.body).toBe("strength-2-fitness-1");
  });

  it("is satisfied with the minimum payment, and closes a loan that is paid off", () => {
    const { gameState, alice } = createTestGame();
    decide(gameState, alice, { kind: "borrow-money", amount: 100 });
    runEndOfWeekUpdates(gameState);
    decide(gameState, alice, { kind: "repay-loan", amount: 50 });
    runEndOfWeekUpdates(gameState);
    expect(alice.loan).toMatchObject({ debt: 66, weeksOverdue: 0 });
    decide(gameState, alice, { kind: "repay-loan", amount: 66 });
    runEndOfWeekUpdates(gameState);
    expect(alice.loan).toBeNull();
  });
});

it("gives a jailed manager no time for exactly as long as their sentence", () => {
  const { gameState, alice } = createTestGame();
  alice.furtherWeeksInJail = 2;
  const timePerWeek = [2, 3, 4].map(() => {
    setUpNewWeek(gameState);
    return alice.actionPoints;
  });
  expect(timePerWeek).toEqual([0, 0, 3]);
});

it("keeps staff and private knowledge, and clears bets and orders, in a new week", () => {
  const { gameState, alice } = createTestGame();
  hireForTest(alice, "Jake", "Trainer");
  signFighterForTest(alice, gameState.weekFighters[0]);
  decide(gameState, alice, { kind: "place-bet", fighterId: "seth-id", size: "small" });
  giveOrder(gameState, alice, "research-fighter", { targetId: "seth-id" });
  giveOrder(gameState, alice, "train-fighter", { performerId: "jake-id", targetId: "robert-id" });
  const facts = alice.fighterFacts.get("seth-id");
  runEndOfWeekUpdates(gameState);
  setUpNewWeek(gameState);

  expect(alice).toMatchObject({ bet: null, actionPoints: 3 });
  expect(alice.employees).toEqual([expect.objectContaining({ id: "jake-id", actionPoints: 1 })]);
  expect(Object.keys(facts ?? {})).toHaveLength(4);
  expect(alice.fighterFacts.get("seth-id")).toEqual(facts);
  expect(gameState.orders).toEqual([]);
});

it("calls the fight a draw when nobody is alive to win it", async () => {
  const { gameState, alice } = createTestGame();
  alice.bet = { fighterId: "seth-id", size: "small" };
  for (const fighter of gameState.weekFighters) fighter.isDead = true;
  await runFightDayStage(gameState, { wait: async () => {}, announceGameState: vi.fn() });
  expect(gameState.pastFights[0].winner).toBeNull();
  expect(alice.money).toBe(750 - 75 + 68);
});

it("gives the game to the last manager who has not given up", () => {
  const { gameState, alice } = createTestGame();
  alice.hasGivenUp = true;
  declareDefaultVictory(gameState);
  expect(gameState.victory).toEqual({ kind: "default", playerId: "bob-id", playerName: "Bob" });
});

it("stops the week loop as soon as somebody wins", async () => {
  const { gameState } = createTestGame();
  const wait = vi.fn(async () => {
    gameState.managers[0].hasGivenUp = true;
  });
  await runWeekLoop(gameState, { wait, announceGameState: vi.fn() });
  expect(gameState.victory?.playerName).toBe("Bob");
  expect(gameState.pastFights).toEqual([]);
});

it("records each week's result once, in order, under ids that are never reused", async () => {
  const { gameState, alice } = createTestGame();
  async function wait(): Promise<void> {
    if (gameState.weekNumber > 20) throw new Error("Stopped");
  }
  await expect(runWeekLoop(gameState, { wait, announceGameState: vi.fn() })).rejects.toThrow(
    "Stopped",
  );
  const ids = alice.activity.map(({ id }) => id);
  expect(ids).toEqual(ids.map((_, index) => index + 1));
  // Now and then a fight is a draw.
  const results = alice.activity.filter(({ message }) =>
    /won this week's fight|week's fight was a draw/.test(message),
  );
  expect(gameState.pastFights.length).toBeGreaterThan(0);
  expect(results).toHaveLength(gameState.pastFights.length);
});
