import { describe, expect, it } from "vitest";
import {
  createTestGame,
  decide,
  giveOrder,
  hireForTest,
  signFighterForTest,
} from "./game-for-tests";
import { findJobSeekers } from "./week-loop/find-job-seekers";

function createSimpleGame() {
  const game = createTestGame();
  game.gameState.gameMode = "simple";
  return game;
}

describe("Simple mode", () => {
  it("refuses an order that only Advanced has", () => {
    const { gameState, alice } = createSimpleGame();
    const [fighter] = gameState.weekFighters;
    signFighterForTest(alice, fighter);

    const answer = giveOrder(gameState, alice, "take-a-dive", { targetId: fighter.id });

    expect(answer.isAccepted).toBe(false);
    expect(gameState.orders).toEqual([]);
  });

  it("lends no money", () => {
    const { gameState, alice } = createSimpleGame();
    const money = alice.money;

    const answer = decide(gameState, alice, { kind: "borrow-money", amount: 100 });

    expect(answer.isAccepted).toBe(false);
    expect(alice.money).toBe(money);
  });

  it("lets a Thug guard a fighter, as in Advanced", () => {
    const { gameState, alice } = createSimpleGame();
    const thugId = hireForTest(alice, "Tom", "Thug");

    const answer = giveOrder(gameState, alice, "guard-fighter", {
      performerId: thugId,
      targetId: gameState.weekFighters[0].id,
    });

    expect(answer.isAccepted).toBe(true);
  });

  it("has nobody but Thugs and fighters looking for work", () => {
    const { gameState } = createSimpleGame();

    const trades = new Set<string>();
    for (let week = 0; week < 50; week += 1) {
      findJobSeekers(gameState);
      for (const jobSeeker of gameState.jobSeekers) {
        trades.add(jobSeeker.kind === "fighter" ? "Fighter" : jobSeeker.profession);
      }
    }

    expect([...trades].toSorted()).toEqual(["Fighter", "Thug"]);
  });
});
