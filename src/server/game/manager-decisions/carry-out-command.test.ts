import { describe, expect, it } from "vitest";
import { createPlayerGameView } from "../create-player-game-view";
import {
  bobId,
  createTestGame,
  decide,
  giveOrder,
  hireForTest,
  signFighterForTest,
} from "../game-for-tests";
import { carryOutCommand } from "./carry-out-command";

describe("bets", () => {
  it("keeps one bet, which can be changed and removed without moving money", () => {
    const { gameState, alice } = createTestGame();
    const startingMoney = alice.money;

    decide(gameState, alice, { kind: "place-bet", fighterId: "seth-id", size: "medium" });
    decide(gameState, alice, { kind: "place-bet", fighterId: "robert-id", size: "small" });
    expect(alice.bet).toEqual({ fighterId: "robert-id", size: "small" });

    decide(gameState, alice, { kind: "remove-bet" });
    expect(alice.bet).toBeNull();
    expect(alice.money).toBe(startingMoney);
  });

  it("keeps the accepted bet when a new one is refused", () => {
    const { gameState, alice } = createTestGame();
    decide(gameState, alice, { kind: "place-bet", fighterId: "seth-id", size: "medium" });

    const answer = decide(gameState, alice, {
      kind: "place-bet",
      fighterId: gameState.fighters[0].id,
      size: "large",
    });

    expect(answer).toEqual({
      isAccepted: false,
      reason: "That fighter is not in this week's fight.",
    });
    expect(alice.bet).toEqual({ fighterId: "seth-id", size: "medium" });
  });

  it("refuses a bet from somebody with no money", () => {
    const { gameState, alice } = createTestGame();
    alice.money = 0;
    const answer = decide(gameState, alice, {
      kind: "place-bet",
      fighterId: "seth-id",
      size: "large",
    });
    expect(answer.isAccepted).toBe(false);
    expect(alice.bet).toBeNull();
  });
});

describe("late and repeated commands", () => {
  const bet = { kind: "place-bet", fighterId: "seth-id", size: "small" } as const;

  it("refuses a command meant for an earlier week", () => {
    const { gameState, alice } = createTestGame();
    gameState.weekNumber = 2;
    const command = { requestId: "late", weekNumber: 1, decision: bet };
    expect(carryOutCommand(gameState, alice.id, command).isAccepted).toBe(false);
    expect(alice.bet).toBeNull();
  });

  it.each(["pre-fight-news", "fight-day", "game-over"] as const)(
    "refuses every command during %s",
    (weekStage) => {
      const { gameState, alice } = createTestGame();
      gameState.weekStage = weekStage;
      expect(decide(gameState, alice, bet).isAccepted).toBe(false);
      expect(decide(gameState, alice, { kind: "borrow-money", amount: 50 }).isAccepted).toBe(false);
      expect(
        giveOrder(gameState, alice, "research-fighter", { targetId: "seth-id" }).isAccepted,
      ).toBe(false);
      expect(alice.money).toBe(750);
    },
  );

  it("carries out a repeated command once, and answers it the same way", () => {
    const { gameState, alice } = createTestGame();
    const command = {
      requestId: "same",
      weekNumber: 1,
      decision: { kind: "borrow-money", amount: 100 },
    } as const;
    expect(carryOutCommand(gameState, alice.id, command)).toEqual({ isAccepted: true });
    expect(carryOutCommand(gameState, alice.id, command)).toEqual({ isAccepted: true });
    expect(alice.money).toBe(850);
    expect(alice.loan?.debt).toBe(100);
  });

  it("refuses somebody who is not in the game", () => {
    const { gameState } = createTestGame();
    const command = { requestId: "stranger", weekNumber: 1, decision: bet };
    expect(carryOutCommand(gameState, "stranger-id", command).isAccepted).toBe(false);
  });
});

describe("orders", () => {
  it("takes the money and time once when an order is accepted", () => {
    const { gameState, alice } = createTestGame();
    const jakeId = hireForTest(alice, "Jake", "Trainer");
    signFighterForTest(alice, gameState.weekFighters[1]);
    const order = { performerId: jakeId, targetId: "seth-id" };

    expect(giveOrder(gameState, alice, "train-fighter", order).isAccepted).toBe(true);
    expect(alice.money).toBe(745);
    expect(alice.actionPoints).toBe(3);
    expect(alice.employees[0].actionPoints).toBe(0);

    // A second order, not a repeat of the first.
    expect(giveOrder(gameState, alice, "train-fighter", order)).toEqual({
      isAccepted: false,
      reason: "Jake is already busy with Train Fighter (Seth), for the rest of this week.",
    });
    expect(alice.money).toBe(745);
    expect(gameState.orders).toHaveLength(1);
  });

  it("refuses to spend time or money that is not there", () => {
    const { gameState, alice } = createTestGame();
    alice.actionPoints = 0;
    const order = { targetId: "seth-id" };
    expect(giveOrder(gameState, alice, "research-fighter", order).isAccepted).toBe(false);

    alice.actionPoints = 3;
    alice.money = 4;
    expect(giveOrder(gameState, alice, "research-fighter", order)).toEqual({
      isAccepted: false,
      reason: "It costs $5 and you have $4.",
    });
  });

  it("does not let a manager use a rival's employee, or an employee of the wrong profession", () => {
    const { gameState, alice, bob } = createTestGame();
    hireForTest(alice, "Larry", "Lawyer");
    const bobsThugId = hireForTest(bob, "Bruce", "Thug");
    hireForTest(alice, "Tim", "Thug");
    const larryId = "larry-id";

    for (const performerId of [bobsThugId, larryId, alice.id]) {
      const order = { performerId, targetId: "seth-id" };
      expect(giveOrder(gameState, alice, "assault-fighter", order).isAccepted).toBe(false);
    }
    expect(gameState.orders).toEqual([]);
  });

  it("checks that each target is allowed", () => {
    const { gameState, alice } = createTestGame();
    hireForTest(alice, "Tim", "Thug");
    hireForTest(alice, "Paul", "Promoter");
    const [, seth] = gameState.weekFighters;
    signFighterForTest(alice, seth);
    const outsider = gameState.fighters[0];
    alice.fighterFacts.set(outsider.id, {});

    function orderWith(abilityName: "assault-fighter" | "promote-fighter", targetId: string) {
      const performerId = abilityName === "assault-fighter" ? "tim-id" : "paul-id";
      return giveOrder(gameState, alice, abilityName, { performerId, targetId });
    }
    expect(orderWith("assault-fighter", "seth-id")).toMatchObject({
      reason: "Seth is your own fighter.",
    });
    expect(orderWith("assault-fighter", outsider.id)).toMatchObject({
      reason: `${outsider.name} is not in this week's fight.`,
    });
    expect(orderWith("assault-fighter", bobId)).toMatchObject({ reason: "Bob is not a fighter." });
    expect(orderWith("promote-fighter", "robert-id")).toMatchObject({
      reason: "Robert is not your fighter.",
    });
    expect(orderWith("assault-fighter", "robert-id").isAccepted).toBe(true);
  });

  it("needs a drug dealer on the staff to dope", () => {
    const { gameState, alice } = createTestGame();
    const order = { targetId: "seth-id" };
    expect(giveOrder(gameState, alice, "dope-fighter", order)).toEqual({
      isAccepted: false,
      reason: "You need a Drug Dealer on your staff.",
    });
    hireForTest(alice, "Dave", "Drug Dealer");
    expect(giveOrder(gameState, alice, "dope-fighter", order).isAccepted).toBe(true);
    expect(giveOrder(gameState, alice, "dope-fighter", order)).toEqual({
      isAccepted: false,
      reason: "You already ordered Dope Fighter on Seth this week.",
    });
  });
});

describe("loans", () => {
  it("lends up to the limit and takes repayments, keeping the balance", () => {
    const { gameState, alice } = createTestGame();
    expect(decide(gameState, alice, { kind: "borrow-money", amount: 501 }).isAccepted).toBe(false);
    expect(decide(gameState, alice, { kind: "borrow-money", amount: 300 }).isAccepted).toBe(true);
    expect(decide(gameState, alice, { kind: "borrow-money", amount: 201 }).isAccepted).toBe(false);
    expect(decide(gameState, alice, { kind: "repay-loan", amount: 301 }).isAccepted).toBe(false);
    expect(decide(gameState, alice, { kind: "repay-loan", amount: 120 }).isAccepted).toBe(true);
    expect(alice.money).toBe(750 + 300 - 120);
    expect(alice.loan).toEqual({
      debt: 180,
      paidBackThisWeek: 120,
      isNew: true,
      weeksOverdue: 0,
    });
  });

  it.each([0, -50, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    "refuses to lend or take back %s",
    (amount) => {
      const { gameState, alice } = createTestGame();
      decide(gameState, alice, { kind: "borrow-money", amount: 100 });
      expect(decide(gameState, alice, { kind: "borrow-money", amount }).isAccepted).toBe(false);
      expect(decide(gameState, alice, { kind: "repay-loan", amount }).isAccepted).toBe(false);
      expect(alice.money).toBe(850);
    },
  );
});

it("tells other managers nothing when one decides", () => {
  const { gameState, alice } = createTestGame();
  signFighterForTest(alice, gameState.weekFighters[1]);
  const before = JSON.stringify(createPlayerGameView(gameState, bobId));
  hireForTest(alice, "Jake", "Trainer");
  decide(gameState, alice, { kind: "place-bet", fighterId: "seth-id", size: "large" });
  decide(gameState, alice, { kind: "borrow-money", amount: 100 });
  giveOrder(gameState, alice, "research-fighter", { targetId: "robert-id" });
  giveOrder(gameState, alice, "train-fighter", { performerId: "jake-id", targetId: "seth-id" });
  giveOrder(gameState, alice, "offer-contract", {
    targetId: gameState.jobSeekers[0].id,
    weeklyPay: 77,
  });
  expect(gameState.orders).toHaveLength(3);
  expect(JSON.stringify(createPlayerGameView(gameState, bobId))).toBe(before);
});
