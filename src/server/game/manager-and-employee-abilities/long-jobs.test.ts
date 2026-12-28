import { afterEach, describe, expect, it, vi } from "vitest";
import type { GameState } from "../game-state";
import {
  aliceId,
  bobId,
  createTestGame,
  giveEvidenceForTest,
  giveOrder,
  hireForTest,
  readMessages,
  signFighterForTest,
  type TestGame,
} from "../game-for-tests";
import { finishLongJobs } from "../week-loop/finish-long-jobs";
import { decideTrial, listDueLawsuits } from "../week-loop/hold-trials";
import {
  resolveOrdersAtEndOfWeek,
  resolveOrdersBeforeFight,
} from "../week-loop/resolve-orders-stages";
import { runEndOfWeekUpdates } from "../week-loop/run-end-of-week-updates";
import { setUpNewWeek } from "../week-loop/set-up-new-week";

function rollEverything(value: number): void {
  vi.spyOn(Math, "random").mockReturnValue(value);
}

afterEach(() => {
  vi.restoreAllMocks();
});

function endWeek(gameState: GameState): void {
  resolveOrdersAtEndOfWeek(gameState);
  holdTrials(gameState);
  finishLongJobs(gameState);
  runEndOfWeekUpdates(gameState);
}

function startNextWeek(gameState: GameState): void {
  setUpNewWeek(gameState);
  gameState.weekStage = "manager-options";
}

// Alice's agent follows Bob, or a fighter.
function sendAgent({ gameState, alice }: TestGame, targetId = bobId) {
  const performerId = hireForTest(alice, "Adam", "Private Agent");
  const agent = alice.employees[0];
  const answer = giveOrder(gameState, alice, "do-surveillance", { performerId, targetId });
  expect(answer.isAccepted).toBe(true);
  return agent;
}

describe("a stakeout", () => {
  it("lasts three weeks, catches crimes in each, keeps the agent busy and ends with a report", () => {
    const game = createTestGame();
    const { gameState, alice, bob } = game;
    const agent = sendAgent(game);
    const dealerId = hireForTest(bob, "Dave", "Drug Dealer");
    bob.employees[0].contract.weeksRemaining = 8;
    rollEverything(0.3);

    for (const week of [1, 2, 3]) {
      expect(gameState.weekNumber).toBe(week);
      expect(agent.actionPoints).toBe(0);
      giveOrder(gameState, bob, "sell-drugs", { performerId: dealerId });
      resolveOrdersBeforeFight(gameState);
      endWeek(gameState);
      expect(alice.evidence).toHaveLength(week);
      startNextWeek(gameState);
    }
    expect(agent).toMatchObject({ job: null, actionPoints: 1 });
    expect(readMessages(alice)).toContain("Adam has stopped following Bob, and caught 3 crimes.");
    expect(readMessages(bob)).not.toContain("following");
  });

  it("gives one manager each crime once, however many agents see it, and rivals their own", () => {
    const game = createTestGame();
    const { gameState, alice, bob } = game;
    sendAgent(game);
    const secondAgentId = hireForTest(alice, "Ada", "Private Agent");
    giveOrder(gameState, alice, "do-surveillance", {
      performerId: secondAgentId,
      targetId: "seth-id",
    });
    const performerId = hireForTest(bob, "Bruce", "Thug");
    giveOrder(gameState, bob, "assault-fighter", { performerId, targetId: "seth-id" });
    rollEverything(0.3);
    resolveOrdersBeforeFight(gameState);
    expect(alice.evidence).toHaveLength(1);
  });

  it("cannot be ordered twice on the same person", () => {
    const game = createTestGame();
    sendAgent(game);
    const performerId = hireForTest(game.alice, "Ada", "Private Agent");
    game.gameState.orders = [];
    expect(
      giveOrder(game.gameState, game.alice, "do-surveillance", { performerId, targetId: bobId }),
    ).toMatchObject({ reason: "Adam is already on it." });
  });
});

describe("a drug sale", () => {
  function sendDealers({ gameState, alice, bob }: TestGame, numberOfDealers: number): void {
    for (let index = 0; index < numberOfDealers; index += 1) {
      const manager = index === 0 ? alice : bob;
      manager.money = 750;
      const performerId = hireForTest(manager, `Dave${index}`, "Drug Dealer", 1);
      manager.employees.at(-1)!.contract = { weeklyPay: 0, weeksRemaining: 8 };
      const answer = giveOrder(gameState, manager, "sell-drugs", { performerId });
      expect(answer.isAccepted).toBe(true);
    }
  }

  it.each([
    { numberOfDealers: 2, weeksAway: 2 },
    { numberOfDealers: 3, weeksAway: 3 },
  ])("takes $weeksAway weeks with $numberOfDealers dealers", ({ numberOfDealers, weeksAway }) => {
    const game = createTestGame();
    const { gameState, alice } = game;
    sendDealers(game, numberOfDealers);
    const [dealer] = alice.employees;
    for (let week = 1; week <= weeksAway; week += 1) {
      expect(alice.money).toBe(350);
      expect(dealer.actionPoints).toBe(0);
      endWeek(gameState);
      startNextWeek(gameState);
    }
    expect(alice.money).toBe(350 + 700);
    expect(dealer).toMatchObject({ job: null, actionPoints: 1 });
  });

  it("does not come back when the dealer leaves", () => {
    const game = createTestGame();
    sendDealers(game, 1);
    game.alice.employees = [];
    for (let week = 1; week <= 3; week += 1) {
      endWeek(game.gameState);
      startNextWeek(game.gameState);
    }
    expect(game.alice.money).toBe(350);
  });
});

describe("a contract that is too short for the job", () => {
  it("is extended for the job, paid in advance, and costs no wages for those weeks", () => {
    const { gameState, alice } = createTestGame();
    const performerId = hireForTest(alice, "Adam", "Private Agent");
    const [agent] = alice.employees;
    agent.contract = { weeklyPay: 40, weeksRemaining: 0 };
    rollEverything(0.99);
    giveOrder(gameState, alice, "do-surveillance", { performerId, targetId: bobId });
    expect(alice.money).toBe(750 - 75 - 2 * 40);
    expect(readMessages(alice)).toContain("$80 of that keeps Adam for 2 more weeks.");

    const weeksWorked = [1, 2, 3].map(() => {
      const isThere = alice.employees.includes(agent);
      resolveOrdersBeforeFight(gameState);
      endWeek(gameState);
      startNextWeek(gameState);
      return isThere;
    });
    expect(weeksWorked).toEqual([true, true, true]);
    expect(alice.employees).toEqual([]);
    expect(alice.money).toBe(750 - 75 - 2 * 40);
  });

  it("is refused when the whole price is too much", () => {
    const { gameState, alice } = createTestGame();
    const performerId = hireForTest(alice, "Adam", "Private Agent");
    alice.employees[0].contract = { weeklyPay: 40, weeksRemaining: 0 };
    alice.money = 100;
    expect(
      giveOrder(gameState, alice, "do-surveillance", { performerId, targetId: bobId }),
    ).toMatchObject({ reason: "It costs $155 and you have $100." });
    expect(alice.employees[0].contract.weeksRemaining).toBe(0);
  });

  it("keeps the lawyer who sued until the trial is over", () => {
    const { gameState, alice, bob } = createTestGame();
    const performerId = hireForTest(alice, "Larry", "Lawyer");
    alice.employees[0].contract = { weeklyPay: 40, weeksRemaining: 1 };
    const evidenceIds = [giveEvidenceForTest(alice, bob)];
    giveOrder(gameState, alice, "prosecute-manager", { performerId, targetId: bobId, evidenceIds });
    for (let week = 1; week <= 3; week += 1) {
      endWeek(gameState);
      startNextWeek(gameState);
    }
    expect(gameState.weekNumber).toBe(4);
    expect(gameState.lawsuits).toHaveLength(1);
    expect(alice.employees.map(({ name }) => name)).toEqual(["Larry"]);
    // Somebody who can defend Bob is always looking for work until then.
    expect(gameState.jobSeekers).toContainEqual(expect.objectContaining({ profession: "Lawyer" }));
    endWeek(gameState);
    expect(gameState.lawsuits).toEqual([]);
    expect(alice.employees).toEqual([]);
  });

  it("keeps the whole gang until a Sinister Victory is decided", () => {
    const { gameState, alice } = createTestGame();
    gameState.weekNumber = 12;
    alice.money = 5000;
    hireForTest(alice, "Hugh", "Hitman");
    hireForTest(alice, "Tim", "Thug");
    alice.employees[0].contract = { weeklyPay: 60, weeksRemaining: 1 };
    alice.employees[1].contract = { weeklyPay: 10, weeksRemaining: 5 };
    expect(giveOrder(gameState, alice, "sinister-victory").isAccepted).toBe(true);
    expect(alice.money).toBe(5000 - 4000 - 2 * 60);
    expect(alice.employees.map(({ contract }) => contract.weeksRemaining)).toEqual([3, 5]);
  });
});

describe("a murder", () => {
  function sendHitman(game: TestGame) {
    const { gameState, alice, bob } = game;
    const [, seth] = gameState.weekFighters;
    signFighterForTest(bob, seth);
    seth.contract = { weeklyPay: 10, weeksRemaining: 8 };
    // Not in this week's fight, which no longer matters.
    gameState.weekFighters = gameState.weekFighters.slice(0, 1);
    const performerId = hireForTest(alice, "Hugh", "Hitman");
    giveOrder(gameState, alice, "murder-fighter", { performerId, targetId: "seth-id" });
    return seth;
  }

  it("happens in the third week at the latest, and only once", () => {
    const game = createTestGame();
    const seth = sendHitman(game);
    // Too high to strike before the final week, and for that attempt to succeed.
    rollEverything(0.99);
    for (let week = 1; week <= 2; week += 1) {
      resolveOrdersBeforeFight(game.gameState);
      expect(game.alice.employees[0].job).not.toBeNull();
      endWeek(game.gameState);
      startNextWeek(game.gameState);
    }
    resolveOrdersBeforeFight(game.gameState);
    expect(seth.isDead).toBe(false);
    expect(game.alice.employees[0].job).toBeNull();
    expect(readMessages(game.alice)).toContain("Hugh failed to murder Seth.");
  });

  it("frees the hitman early when it happens in the first week", () => {
    const game = createTestGame();
    const seth = sendHitman(game);
    rollEverything(0.1);
    resolveOrdersBeforeFight(game.gameState);
    expect(seth.isDead).toBe(true);
    startNextWeek(game.gameState);
    expect(game.alice.employees[0]).toMatchObject({ job: null, actionPoints: 1 });
  });

  it("is called off when the fighter signs with whoever ordered it", () => {
    const game = createTestGame();
    const seth = sendHitman(game);
    seth.managerId = aliceId;
    rollEverything(0.1);
    resolveOrdersBeforeFight(game.gameState);
    expect(seth.isDead).toBe(false);
    expect(readMessages(game.alice)).toContain("who fights for you now");
  });
});

it("warns a followed fighter's manager in the same words for an agent and a hitman", () => {
  const warnings = (["Private Agent", "Hitman"] as const).map((profession) => {
    const { gameState, alice, bob } = createTestGame();
    signFighterForTest(bob, gameState.weekFighters[1]);
    const performerId = hireForTest(alice, "Adam", profession);
    const abilityName = profession === "Hitman" ? "murder-fighter" : "do-surveillance";
    giveOrder(gameState, alice, abilityName, { performerId, targetId: "seth-id" });
    // Enough to be noticed, and too high to strike in the first week.
    rollEverything(0.35);
    resolveOrdersBeforeFight(gameState);
    vi.restoreAllMocks();
    const { subject, message, alert } = bob.activity.at(-1)!;
    return { subject, message, alert };
  });
  expect(warnings[0]).toMatchObject({ subject: "Seth is followed", alert: "being-followed" });
  expect(warnings[1]).toEqual(warnings[0]);
});

// Decides the trials that are due and gives their effect at once, with nobody watching.
function holdTrials(gameState: GameState): void {
  for (const lawsuit of listDueLawsuits(gameState)) {
    decideTrial(gameState, lawsuit)?.deliverVerdict();
  }
}
