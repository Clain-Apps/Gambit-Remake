import { expect, it } from "vitest";
import { createPlayerGameView } from "./create-player-game-view";
import {
  aliceId,
  bobId,
  createTestGame,
  decide,
  giveEvidenceForTest,
  giveOrder,
  hireForTest,
  signFighterForTest,
} from "./game-for-tests";

it("shows fighters' names, and hides their facts until they are learned", () => {
  const { gameState } = createTestGame();
  const view = createPlayerGameView(gameState, aliceId);
  const [robert, seth] = gameState.weekFighters;
  expect(view.weekFighters).toEqual([
    { id: "robert-id", name: "Robert", portrait: robert.portrait, physique: robert.physique },
    { id: "seth-id", name: "Seth", portrait: seth.portrait, physique: seth.physique },
  ]);
  for (const fighter of view.office.fighters) expect(fighter.facts).toEqual({});
});

it("only lets a manager know of fighters who fought or looked for work", () => {
  const { gameState } = createTestGame();
  const { office } = createPlayerGameView(gameState, aliceId);
  expect(office.fighters.length).toBeLessThan(10);
  expect(gameState.fighters.length).toBeGreaterThan(20);
});

it("never sends one manager's secrets to another", () => {
  const { gameState, alice, bob } = createTestGame();
  hireForTest(alice, "Secretagent", "Private Agent", 3);
  hireForTest(alice, "Secretlawyer", "Lawyer");
  giveEvidenceForTest(alice, bob);
  signFighterForTest(alice, gameState.weekFighters[1]);
  gameState.weekFighters[1].requestedContract = { weeklyPay: 4321, numberOfWeeks: 7 };
  alice.money = 98_765;
  decide(gameState, alice, { kind: "place-bet", fighterId: "seth-id", size: "large" });
  decide(gameState, alice, { kind: "borrow-money", amount: 432 });
  giveOrder(gameState, alice, "research-fighter", { targetId: "robert-id" });
  giveOrder(gameState, alice, "do-surveillance", {
    performerId: "secretagent-id",
    targetId: bobId,
  });
  giveOrder(gameState, alice, "prosecute-manager", {
    performerId: "secretlawyer-id",
    targetId: bobId,
    evidenceIds: ["evidence-1"],
  });
  expect(gameState.orders).toHaveLength(3);

  const sentToBob = JSON.stringify(createPlayerGameView(gameState, bobId));
  for (const secret of [
    "Secretagent",
    "Secretlawyer",
    "evidence-1",
    "Seen in the act",
    `:${alice.money}`,
    ":432",
    ":4321",
    "Lawsuit",
    "do-surveillance",
    "strength",
    ...gameState.orders.map(({ id }) => id),
  ]) {
    expect(sentToBob).not.toContain(secret);
  }
  expect(createPlayerGameView(gameState, bobId).revealedBets).toEqual([]);
  expect(createPlayerGameView(gameState, aliceId).office.orders).toHaveLength(3);
});

it("reveals who backed whom on fight day, but not the amount", () => {
  const { gameState, alice } = createTestGame();
  decide(gameState, alice, { kind: "place-bet", fighterId: "seth-id", size: "large" });
  gameState.weekStage = "fight-day";
  expect(createPlayerGameView(gameState, bobId).revealedBets).toEqual([
    { playerId: aliceId, fighterId: "seth-id", size: "large" },
  ]);
});

it("shows a manager everything about their own fighter, under the same id as in the fight", () => {
  const { gameState, alice } = createTestGame();
  const seth = gameState.weekFighters[1];
  seth.publicity = 0;
  signFighterForTest(alice, seth);
  const record = createPlayerGameView(gameState, aliceId).office.fighters.filter(
    ({ id }) => id === "seth-id",
  );
  expect(record).toHaveLength(1);
  expect(record[0].isYours).toBe(true);
  expect(record[0].facts.publicity).toEqual({ value: 0, observedInWeek: 1 });
  expect(record[0].facts.managerName?.value).toBe("Alice");
});
