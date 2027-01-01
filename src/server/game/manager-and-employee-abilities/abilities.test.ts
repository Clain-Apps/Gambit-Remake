import { chooseBodyForStats } from "@/shared-game-rules/fighter-physique";
import { afterEach, describe, expect, it, vi } from "vitest";
import { weighOffer } from "@/shared-game-rules/ability-outcomes";
import type { ManagerDecision } from "@/shared-types/game/manager-command";
import { createPlayerGameView } from "../create-player-game-view";
import type { GameState } from "../game-state";
import {
  aliceId,
  bobId,
  createTestGame,
  decide,
  giveEvidenceForTest,
  giveOrder,
  hireForTest,
  readMessages,
  signFighterForTest,
} from "../game-for-tests";
import { decideTrial, listDueLawsuits } from "../week-loop/hold-trials";
import { setUpNewWeek } from "../week-loop/set-up-new-week";
import { writeNewspapers } from "../write-newspapers";
import { decideVictoryAttempts, finishVictoryAttempt } from "./attempt-victory";
import { answerContractOffers } from "./offer-contract";
import { resolveWaitingOrders } from "./resolve-orders";

// Every chance in these tests is decided by this one value from 0 to 1. A low value succeeds.
function rollEverything(value: number): void {
  vi.spyOn(Math, "random").mockReturnValue(value);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("research", () => {
  it("teaches random facts at once, only to the manager who paid", () => {
    const { gameState, alice, bob } = createTestGame();
    giveOrder(gameState, alice, "research-fighter", { targetId: "seth-id" });

    expect(Object.values(alice.fighterFacts.get("seth-id") ?? {})).toHaveLength(4);
    expect(bob.fighterFacts.get("seth-id")).toEqual({});
  });

  it("keeps facts it did not refresh as they were, with the week they were seen", () => {
    const { gameState, alice } = createTestGame();
    alice.fighterFacts.set("seth-id", { strength: { value: 99, observedInWeek: 1 } });
    gameState.weekNumber = 3;
    // With this roll the shuffle moves the first fact, strength, to the end, so it is not picked.
    rollEverything(0);
    giveOrder(gameState, alice, "research-fighter", { targetId: "seth-id" });

    const facts = alice.fighterFacts.get("seth-id") ?? {};
    expect(facts.strength).toEqual({ value: 99, observedInWeek: 1 });
    expect(Object.values(facts).filter(({ observedInWeek }) => observedInWeek === 3)).toHaveLength(
      4,
    );
  });

  it("stops once everything is known this week", () => {
    const { gameState, alice } = createTestGame();
    giveOrder(gameState, alice, "research-fighter", { targetId: "seth-id" });
    giveOrder(gameState, alice, "research-fighter", { targetId: "seth-id" });
    expect(giveOrder(gameState, alice, "research-fighter", { targetId: "seth-id" })).toMatchObject({
      reason: "You already learned everything about Seth this week.",
    });
    expect(alice.actionPoints).toBe(1);
  });
});

it("investigation teaches as many facts as the agent's skill, frozen at that moment", () => {
  const { gameState, alice, bob } = createTestGame();
  const performerId = hireForTest(alice, "Adam", "Private Agent", 3);
  // With this roll the shuffle changes nothing, so the first three facts are learned.
  rollEverything(0.999999);
  giveOrder(gameState, alice, "investigate-manager", { performerId, targetId: bobId });
  bob.money = 1;

  const { facts } = createPlayerGameView(gameState, aliceId).office.rivals[0];
  expect(Object.keys(facts)).toEqual(["money", "debt", "employees"]);
  expect(facts.money).toEqual({ value: 750, observedInWeek: 1 });
  expect(facts.debt?.value).toBe(0);
  expect(createPlayerGameView(gameState, bobId).office.rivals[0].facts).toEqual({});
});

describe("training", () => {
  it("changes a fighter's body once their stats have grown enough", () => {
    const { gameState, alice } = createTestGame();
    const seth = gameState.weekFighters[1];
    signFighterForTest(alice, seth);
    const look = seth.portrait;
    Object.assign(seth, { strength: 6, fitness: 6, trainingProgress: 1000 });
    giveOrder(gameState, alice, "train-fighter", { targetId: "seth-id" });
    resolveWaitingOrders(gameState, "before-fight");
    expect(seth.strength).toBeGreaterThan(6);
    expect(seth.fitness).toBeGreaterThan(6);
    expect(seth.portrait).toEqual({ ...look, body: chooseBodyForStats(seth) });
    expect(seth.portrait.body).not.toBe(look.body);
  });

  it("waits for the stage to end, then happens once", () => {
    const { gameState, alice } = createTestGame();
    const performerId = hireForTest(alice, "Jake", "Trainer", 2);
    const seth = gameState.weekFighters[1];
    signFighterForTest(alice, seth);
    const { fitness } = seth;
    rollEverything(0.99);
    giveOrder(gameState, alice, "train-fighter", { performerId, targetId: "seth-id" });
    expect(seth.fitness).toBe(fitness);

    resolveWaitingOrders(gameState, "before-fight");
    resolveWaitingOrders(gameState, "before-fight");
    expect(seth.fitness).toBe(fitness + 1);
    expect(gameState.preFightNews).toHaveLength(1);
  });

  it("keeps progress for later when it is not enough for a gain", () => {
    const { gameState, alice } = createTestGame();
    signFighterForTest(alice, gameState.weekFighters[1]);
    rollEverything(0.99);
    giveOrder(gameState, alice, "train-fighter", { targetId: "seth-id" });
    resolveWaitingOrders(gameState, "before-fight");
    expect(gameState.weekFighters[1].trainingProgress).toBe(1);
    expect(readMessages(alice)).toContain("Seth trained, but needs more");
  });

  it("seldom teaches a fighter skill, for good", () => {
    const { gameState, alice } = createTestGame();
    const seth = gameState.weekFighters[1];
    signFighterForTest(alice, seth);
    const { skill } = seth;
    function trainOnce(roll: number): void {
      rollEverything(roll);
      seth.exhaustion = 0;
      giveOrder(gameState, alice, "train-fighter", { targetId: "seth-id" });
      resolveWaitingOrders(gameState, "before-fight");
    }
    // Too high for an injury when fresh, and too high for skill.
    trainOnce(0.06);
    expect(seth.skill).toBe(skill);
    trainOnce(0.04);
    expect(seth.skill).toBe(skill + 1);
    expect(readMessages(alice)).toContain("skill went up by 1");
  });

  it("can be repeated, and exhausts a fighter until they have rested for some weeks", () => {
    const { gameState, alice } = createTestGame();
    const seth = gameState.weekFighters[1];
    signFighterForTest(alice, seth);
    rollEverything(0.99);
    for (let session = 1; session <= 3; session += 1) {
      expect(giveOrder(gameState, alice, "train-fighter", { targetId: "seth-id" }).isAccepted).toBe(
        true,
      );
    }
    resolveWaitingOrders(gameState, "before-fight");
    expect(seth.exhaustion).toBe(75);
    const exhaustionPerWeek = [2, 3, 4, 5].map(() => {
      setUpNewWeek(gameState);
      return seth.exhaustion;
    });
    expect(exhaustionPerWeek).toEqual([55, 35, 15, 0]);
  });

  it("can injure a fighter for this week and the next two, and lets them train at a higher risk", () => {
    const { gameState, alice } = createTestGame();
    const seth = gameState.weekFighters[1];
    signFighterForTest(alice, seth);
    rollEverything(0);
    giveOrder(gameState, alice, "train-fighter", { targetId: "seth-id" });
    resolveWaitingOrders(gameState, "before-fight");
    expect(seth.trainingProgress).toBe(0);
    expect(giveOrder(gameState, alice, "train-fighter", { targetId: "seth-id" }).isAccepted).toBe(
      true,
    );
    const wasInjured = [1, 2, 3, 4].map(() => {
      const { isInjured } = seth.condition;
      setUpNewWeek(gameState);
      return isInjured;
    });
    expect(wasInjured).toEqual([true, true, true, false]);
  });

  it("is only for your own fighters", () => {
    const { gameState, alice } = createTestGame();
    expect(giveOrder(gameState, alice, "train-fighter", { targetId: "seth-id" }).isAccepted).toBe(
      false,
    );
  });
});

it("promotion raises publicity by the promoter's skill, and no higher than 5", () => {
  const { gameState, alice } = createTestGame();
  const seth = gameState.weekFighters[1];
  signFighterForTest(alice, seth);
  const performerId = hireForTest(alice, "Paul", "Promoter", 3);
  giveOrder(gameState, alice, "promote-fighter", { performerId, targetId: "seth-id" });
  resolveWaitingOrders(gameState, "before-fight");
  expect(seth.publicity).toBe(3);

  const secondPerformerId = hireForTest(alice, "Pam", "Promoter", 3);
  gameState.orders = [];
  giveOrder(gameState, alice, "promote-fighter", {
    performerId: secondPerformerId,
    targetId: "seth-id",
  });
  resolveWaitingOrders(gameState, "before-fight");
  expect(seth.publicity).toBe(5);

  const thirdPerformerId = hireForTest(alice, "Pete", "Promoter", 1);
  gameState.orders = [];
  const order = { performerId: thirdPerformerId, targetId: "seth-id" };
  expect(giveOrder(gameState, alice, "promote-fighter", order)).toMatchObject({
    isAccepted: false,
  });
});

it("taking a dive marks your own fighter", () => {
  const { gameState, alice } = createTestGame();
  const seth = gameState.weekFighters[1];
  signFighterForTest(alice, seth);
  giveOrder(gameState, alice, "take-a-dive", { targetId: "seth-id" });
  resolveWaitingOrders(gameState, "before-fight");
  expect(seth.condition.isTakingADive).toBe(true);
  expect(alice.money).toBe(550);
});

describe("attacks", () => {
  it("injure an unguarded fighter", () => {
    const { gameState, alice } = createTestGame();
    const performerId = hireForTest(alice, "Tim", "Thug");
    rollEverything(0.5);
    giveOrder(gameState, alice, "assault-fighter", { performerId, targetId: "seth-id" });
    resolveWaitingOrders(gameState, "before-fight");
    expect(gameState.weekFighters[1].condition).toMatchObject({
      isInjured: true,
      wasAssaulted: true,
    });
  });

  it("are stopped by a rival's guard, and the news does not name anybody behind it", () => {
    const { gameState, alice, bob } = createTestGame();
    const performerId = hireForTest(alice, "Tim", "Thug");
    const guardId = hireForTest(bob, "Bruce", "Thug", 3);
    // The same roll that succeeds above.
    rollEverything(0.5);
    giveOrder(gameState, alice, "assault-fighter", { performerId, targetId: "seth-id" });
    giveOrder(gameState, bob, "guard-fighter", { performerId: guardId, targetId: "seth-id" });
    resolveWaitingOrders(gameState, "before-fight");

    expect(gameState.weekFighters[1].condition.isInjured).toBe(false);
    expect(gameState.preFightNews).toHaveLength(1);
    const [{ headline, reports }] = writeNewspapers(gameState);
    expect(headline).toBe("Guard blocks attack");
    expect(reports[0].message).not.toMatch(/Alice|Tim|Bob|Bruce/);
  });

  it.each([
    { roll: 0.02, effect: "isDead" },
    { roll: 0.3, effect: "isHallucinating" },
    { roll: 0.6, effect: "isSick" },
  ] as const)("can poison a fighter until $effect", ({ roll, effect }) => {
    const { gameState, alice } = createTestGame();
    const performerId = hireForTest(alice, "Adam", "Private Agent");
    hireForTest(alice, "Dave", "Drug Dealer");
    rollEverything(roll);
    giveOrder(gameState, alice, "poison-fighter", { performerId, targetId: "seth-id" });
    resolveWaitingOrders(gameState, "before-fight");
    const { isDead, condition } = gameState.weekFighters[1];
    expect({ isDead, ...condition }[effect]).toBe(true);
  });

  it("remove only the murdered fighter, and tell their manager", () => {
    const { gameState, alice, bob } = createTestGame();
    const [robert, seth] = gameState.weekFighters;
    signFighterForTest(bob, robert);
    signFighterForTest(bob, seth);
    const hitmanId = hireForTest(alice, "Hugh", "Hitman");
    const dealerId = hireForTest(alice, "Dave", "Drug Dealer");
    rollEverything(0.1);
    giveOrder(gameState, alice, "murder-fighter", { performerId: hitmanId, targetId: "seth-id" });
    expect(dealerId).toBeDefined();
    giveOrder(gameState, alice, "dope-fighter", { targetId: "seth-id" });
    resolveWaitingOrders(gameState, "before-fight");

    expect(seth).toMatchObject({ isDead: true, managerId: null, contract: null });
    expect(robert).toMatchObject({ isDead: false, managerId: bobId });
    expect(readMessages(bob)).toContain("Your fighter Seth was murdered.");
    expect(readMessages(alice)).toContain("Dope Fighter did not happen, because Seth was found");
    expect(createPlayerGameView(gameState, aliceId).office.fighters).toContainEqual(
      expect.objectContaining({ id: "seth-id", isDead: true }),
    );
  });

  it.each([
    { roll: 0.01, isDead: true },
    { roll: 0.5, isDead: false },
  ])("include doping, which can kill (roll $roll)", ({ roll, isDead }) => {
    const { gameState, alice } = createTestGame();
    hireForTest(alice, "Dave", "Drug Dealer");
    rollEverything(roll);
    giveOrder(gameState, alice, "dope-fighter", { targetId: "seth-id" });
    resolveWaitingOrders(gameState, "before-fight");
    const seth = gameState.weekFighters[1];
    expect(seth.isDead).toBe(isDead);
    expect(seth.condition.isDoped).toBe(!isDead);
  });
});

describe("surveillance", () => {
  it("sees a crime that was ordered before the surveillance was", () => {
    const { gameState, alice, bob } = createTestGame();
    const thugId = hireForTest(bob, "Bruce", "Thug");
    const agentId = hireForTest(alice, "Adam", "Private Agent");
    rollEverything(0.5);
    giveOrder(gameState, bob, "assault-fighter", { performerId: thugId, targetId: "seth-id" });
    giveOrder(gameState, alice, "do-surveillance", { performerId: agentId, targetId: "seth-id" });
    resolveWaitingOrders(gameState, "before-fight");

    expect(alice.evidence).toEqual([
      expect.objectContaining({ accusedId: bobId, crime: "assault-fighter", weekNumber: 1 }),
    ]);
    expect(bob.evidence).toEqual([]);
    expect(readMessages(bob)).not.toContain("Adam");
  });

  it.each([
    ["assault-fighter", "Thug"],
    ["dope-fighter", null],
    ["poison-fighter", "Hitman"],
    ["murder-fighter", "Hitman"],
    ["sell-drugs", "Drug Dealer"],
  ] as const)("puts a watched manager's %s in the evidence folder", (crime, profession) => {
    const { gameState, alice, bob } = createTestGame();
    bob.money = 5000;
    const dealerId = hireForTest(bob, "Dave", "Drug Dealer");
    const performerId =
      profession === null
        ? bobId
        : profession === "Drug Dealer"
          ? dealerId
          : hireForTest(bob, "Bruce", profession);
    const agentId = hireForTest(alice, "Adam", "Private Agent");
    rollEverything(0.3);
    const targetId = crime === "sell-drugs" ? null : "seth-id";
    expect(giveOrder(gameState, bob, crime, { performerId, targetId }).isAccepted).toBe(true);
    giveOrder(gameState, alice, "do-surveillance", { performerId: agentId, targetId: bobId });
    resolveWaitingOrders(gameState, "before-fight");
    resolveWaitingOrders(gameState, "end-of-week");

    expect(createPlayerGameView(gameState, aliceId).office.evidence).toEqual([
      expect.objectContaining({ accusedId: bobId, crime }),
    ]);
  });

  it("does not collect evidence of a manager's own crimes", () => {
    const { gameState, alice } = createTestGame();
    const thugId = hireForTest(alice, "Tim", "Thug");
    const agentId = hireForTest(alice, "Adam", "Private Agent");
    rollEverything(0.5);
    giveOrder(gameState, alice, "assault-fighter", { performerId: thugId, targetId: "seth-id" });
    giveOrder(gameState, alice, "do-surveillance", { performerId: agentId, targetId: "seth-id" });
    resolveWaitingOrders(gameState, "before-fight");
    expect(alice.evidence).toEqual([]);
  });
});

describe("prosecution", () => {
  it("leaves neither side free to start another lawsuit until it is heard", () => {
    const { gameState, alice, bob } = createTestGame();
    const performerId = hireForTest(alice, "Larry", "Lawyer");
    const evidenceIds = [giveEvidenceForTest(alice, bob)];
    giveOrder(gameState, alice, "prosecute-manager", { performerId, targetId: bobId, evidenceIds });

    const answer = giveOrder(gameState, bob, "prosecute-manager", {
      performerId: hireForTest(bob, "Bruce", "Lawyer"),
      targetId: "alice-id",
      evidenceIds: [giveEvidenceForTest(bob, alice)],
    });
    expect(answer.isAccepted).toBe(false);
  });

  it("only accepts your own evidence against the manager being prosecuted", () => {
    const { gameState, alice, bob } = createTestGame();
    const order = { performerId: hireForTest(alice, "Larry", "Lawyer"), targetId: bobId };
    expect(giveOrder(gameState, alice, "prosecute-manager", order).isAccepted).toBe(false);

    const evidenceId = giveEvidenceForTest(alice, bob);
    for (const evidenceIds of [[], ["made-up"], [evidenceId, evidenceId]]) {
      const answer = giveOrder(gameState, alice, "prosecute-manager", { ...order, evidenceIds });
      expect(answer.isAccepted).toBe(false);
    }
    expect(alice.money).toBe(750);
  });

  it("pays the fine to the winner, jails for murder, and uses up the evidence", () => {
    const { gameState, alice, bob } = createTestGame();
    const performerId = hireForTest(alice, "Larry", "Lawyer");
    hireForTest(bob, "Bruce", "Thug");
    hireForTest(bob, "Jake", "Trainer");
    const evidenceIds = [giveEvidenceForTest(alice, bob, "murder-fighter")];
    giveEvidenceForTest(alice, bob, "assault-fighter");
    bob.money = 1000;
    rollEverything(0.5);
    giveOrder(gameState, alice, "prosecute-manager", { performerId, targetId: bobId, evidenceIds });
    expect(gameState.preFightNews[0]).toMatchObject({
      event: "manager-prosecuted",
      message: "Alice has filed a lawsuit against Bob. The trial is in week 4.",
    });

    holdTrials(gameState);
    expect(bob.money).toBe(1000);
    gameState.weekNumber = 4;
    holdTrials(gameState);
    expect(bob.money).toBe(775);
    expect(alice.money).toBe(750 - 200 + 225);
    expect(bob.furtherWeeksInJail).toBe(1);
    expect(bob.employees.map(({ name }) => name)).toEqual(["Jake"]);
    expect(alice.evidence.map(({ crime }) => crime)).toEqual(["assault-fighter"]);
  });

  it("uses up the evidence of a lost case, and takes no money", () => {
    const { gameState, alice, bob } = createTestGame();
    const performerId = hireForTest(alice, "Larry", "Lawyer", 1);
    const evidenceIds = [giveEvidenceForTest(alice, bob)];
    rollEverything(0.95);
    giveOrder(gameState, alice, "prosecute-manager", { performerId, targetId: bobId, evidenceIds });
    gameState.weekNumber = 4;
    holdTrials(gameState);
    expect(bob.money).toBe(750);
    expect(alice.evidence).toEqual([]);
    expect(readMessages(alice)).toContain("The case against Bob failed");
  });

  it("takes more evidence until the trial, and hides it from the accused", () => {
    const { gameState, alice, bob } = createTestGame();
    const performerId = hireForTest(alice, "Larry", "Lawyer");
    const evidenceIds = [giveEvidenceForTest(alice, bob)];
    giveOrder(gameState, alice, "prosecute-manager", { performerId, targetId: bobId, evidenceIds });
    const [lawsuit] = gameState.lawsuits;
    const laterEvidence = { ...lawsuit.evidence[0], id: "later-evidence" };
    alice.evidence.push(laterEvidence);

    const decision: ManagerDecision = {
      kind: "add-evidence",
      lawsuitId: lawsuit.id,
      evidenceIds: ["later-evidence"],
    };
    expect(decide(gameState, bob, decision).isAccepted).toBe(false);
    expect(decide(gameState, alice, decision).isAccepted).toBe(true);
    expect(decide(gameState, alice, decision).isAccepted).toBe(false);
    expect(lawsuit.evidence).toHaveLength(2);
    expect(alice.evidence).toEqual([]);
    expect(createPlayerGameView(gameState, bobId).office.lawsuits).toEqual([
      { id: lawsuit.id, prosecutorId: aliceId, accusedId: bobId, trialWeek: 4, evidence: [] },
    ]);
  });
});

describe("contract offers", () => {
  function createGameWithOffers(alicePay: number, bobPay: number) {
    const game = createTestGame();
    const { gameState, alice, bob } = game;
    gameState.jobSeekers = [
      {
        kind: "professional",
        id: "jake-id",
        name: "Jake",
        portrait: null,
        profession: "Trainer",
        skill: 2,
        requestedContract: { weeklyPay: 100, numberOfWeeks: 6 },
      },
    ];
    giveOrder(gameState, alice, "offer-contract", { targetId: "jake-id", weeklyPay: alicePay });
    giveOrder(gameState, bob, "offer-contract", { targetId: "jake-id", weeklyPay: bobPay });
    return game;
  }

  it("hire nobody until the end of the week", () => {
    const { gameState, alice } = createGameWithOffers(100, 110);
    resolveWaitingOrders(gameState, "before-fight");
    expect(alice.employees).toEqual([]);
    expect(createPlayerGameView(gameState, aliceId).office.orders).toEqual([
      expect.objectContaining({ isResolved: false, weeklyPay: 100 }),
    ]);
  });

  it("give the candidate to the highest bidder only, and tell both", () => {
    const { gameState, alice, bob } = createGameWithOffers(100, 110);
    resolveWaitingOrders(gameState, "end-of-week");
    resolveWaitingOrders(gameState, "end-of-week");
    expect(alice.employees).toEqual([]);
    expect(bob.employees).toEqual([
      expect.objectContaining({
        id: "jake-id",
        contract: { weeklyPay: 110, weeksRemaining: 6 },
      }),
    ]);
    expect(gameState.jobSeekers).toEqual([]);
    expect(readMessages(alice)).toContain("Jake turned down your offer of $100");
    expect(readMessages(alice)).not.toContain("110");
    expect(readMessages(bob)).toContain("Jake accepted your offer: $110 a week for 6 weeks.");
  });

  it.each([
    { roll: 0, isHired: true },
    { roll: 0.999, isHired: false },
  ])("below the asking price can go either way (roll $roll)", ({ roll, isHired }) => {
    const { gameState, alice, bob } = createGameWithOffers(60, 1);
    rollEverything(roll);
    resolveWaitingOrders(gameState, "end-of-week");
    expect(alice.employees).toHaveLength(isHired ? 1 : 0);
    expect(bob.employees).toEqual([]);
    expect(readMessages(bob)).toContain("declined your offer of $1 a week as too low");
  });

  it("are refused exactly as often as the ability card says", () => {
    const numberOfRolls = 1000;
    let hired = 0;
    for (let index = 0; index < numberOfRolls; index += 1) {
      const { gameState, alice } = createGameWithOffers(80, 1);
      rollEverything((index + 0.5) / numberOfRolls);
      answerContractOffers(gameState, gameState.orders);
      hired += alice.employees.length;
      vi.restoreAllMocks();
    }
    expect((hired / numberOfRolls) * 100).toBeCloseTo(weighOffer(80, 100).percentage);
  });

  it("that tie are settled by chance, for exactly one manager", () => {
    const { gameState, alice, bob } = createGameWithOffers(100, 100);
    resolveWaitingOrders(gameState, "end-of-week");
    expect(alice.employees.length + bob.employees.length).toBe(1);
  });

  it("need sensible pay and somebody who is looking for work", () => {
    const { gameState, alice } = createTestGame();
    const targetId = gameState.jobSeekers[0].id;
    for (const weeklyPay of [null, 0, -5, 1.5, 1_000_000]) {
      const answer = giveOrder(gameState, alice, "offer-contract", { targetId, weeklyPay });
      expect(answer.isAccepted).toBe(false);
    }
    expect(
      giveOrder(gameState, alice, "offer-contract", { targetId: "seth-id", weeklyPay: 10 }),
    ).toMatchObject({ reason: "Seth is not looking for a contract this week." });
  });
});

describe("victories", () => {
  // Announces every attempt, lets the weeks go by, and lets everybody watch the outcome to the end.
  function resolveAttempts(gameState: GameState): void {
    resolveWaitingOrders(gameState, "before-fight");
    decideVictoryAttempts(gameState);
    expect(gameState.victoryAttempts).toEqual([]);
    gameState.weekNumber += 3;
    decideVictoryAttempts(gameState);
    for (const attempt of gameState.victoryAttempts) finishVictoryAttempt(gameState, attempt);
  }

  it.each([
    { abilityName: "wealth-victory", profession: "Lawyer" },
    { abilityName: "sinister-victory", profession: "Hitman" },
  ] as const)(
    "$abilityName opens in week 12 with money and a $profession",
    ({ abilityName, profession }) => {
      const { gameState, alice } = createTestGame();
      alice.money = 20_000;
      expect(giveOrder(gameState, alice, abilityName)).toMatchObject({
        reason: "Opens in week 12. It is week 1.",
      });
      gameState.weekNumber = 12;
      expect(giveOrder(gameState, alice, abilityName)).toMatchObject({
        reason: `You need a ${profession} on your staff.`,
      });
      hireForTest(alice, "Leo", profession);
      alice.money = 3999;
      expect(giveOrder(gameState, alice, abilityName).isAccepted).toBe(false);

      alice.money = 20_000;
      expect(giveOrder(gameState, alice, abilityName).isAccepted).toBe(true);
      expect(gameState.victory).toBeNull();
      expect(giveOrder(gameState, alice, abilityName)).toMatchObject({
        reason: "You are already attempting this.",
      });
      resolveAttempts(gameState);
      expect(gameState.victory).toMatchObject({ playerId: aliceId });
    },
  );

  it("fail with Wealth against a richer rival with equal lawyers, and keep the money", () => {
    const { gameState, alice, bob } = createTestGame();
    gameState.weekNumber = 12;
    hireForTest(alice, "Larry", "Lawyer", 2);
    hireForTest(bob, "Leo", "Lawyer", 2);
    alice.money = 8500;
    giveOrder(gameState, alice, "wealth-victory");
    resolveAttempts(gameState);
    expect(gameState.victory).toBeNull();
    expect(alice.money).toBe(500);
    expect(gameState.preFightNews.at(-1)).toMatchObject({
      event: "victory-attempt-failed",
      message: "Alice attempted a Wealth Victory and failed.",
    });
  });

  it("fail with Sinister when only equal to the average rival", () => {
    const { gameState, alice, bob } = createTestGame();
    gameState.weekNumber = 12;
    hireForTest(alice, "Hugh", "Hitman", 1);
    hireForTest(bob, "Bruce", "Thug", 2);
    alice.money = 4000;
    giveOrder(gameState, alice, "sinister-victory");
    resolveAttempts(gameState);
    expect(gameState.victoryAttempts).toMatchObject([{ kind: "sinister", isSuccessful: false }]);
    expect(gameState.victory).toBeNull();
  });

  it("start one tournament for a Domination Victory, and give a second host the money back", () => {
    const { gameState, alice, bob } = createTestGame();
    gameState.weekNumber = 12;
    alice.money = 4000;
    expect(giveOrder(gameState, alice, "domination-victory")).toMatchObject({
      reason: "At least 8 fighters must be under contract across all managers.",
    });
    for (const fighter of gameState.fighters.slice(0, 8)) signFighterForTest(bob, fighter);
    bob.money = 4000;
    expect(giveOrder(gameState, alice, "domination-victory").isAccepted).toBe(true);
    expect(giveOrder(gameState, bob, "domination-victory").isAccepted).toBe(true);
    expect([alice.money, bob.money]).toEqual([0, 0]);
    resolveWaitingOrders(gameState, "before-fight");
    expect([alice.money, bob.money]).toEqual([0, 4000]);
    gameState.orders = [];
    expect(giveOrder(gameState, bob, "domination-victory")).toMatchObject({
      reason: "Alice is already attempting this. It is decided in week 15.",
    });
    gameState.weekNumber = 15;
    decideVictoryAttempts(gameState);
    expect(gameState.tournamentHost?.name).toBe("Alice");
  });
});

it("only lets a manager with no money give up, and ends their decisions", () => {
  const { gameState, alice } = createTestGame();
  expect(giveOrder(gameState, alice, "give-up").isAccepted).toBe(false);
  alice.money = 0;
  expect(giveOrder(gameState, alice, "give-up").isAccepted).toBe(true);
  expect(alice.hasGivenUp).toBe(true);
  expect(giveOrder(gameState, alice, "give-up")).toMatchObject({
    reason: "You have given up, so you can only watch.",
  });
});

// Decides the trials that are due and gives their effect at once, with nobody watching.
function holdTrials(gameState: GameState): void {
  for (const lawsuit of listDueLawsuits(gameState)) {
    decideTrial(gameState, lawsuit)?.deliverVerdict();
  }
}
