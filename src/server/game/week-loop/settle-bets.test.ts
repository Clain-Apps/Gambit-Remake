import { expect, it } from "vitest";
import {
  addFighterToFight,
  createTestGame,
  readMessages,
  signFighterForTest,
} from "../game-for-tests";
import { settleBets } from "./settle-bets";

it("takes a losing stake from the money there is when the fight ends", () => {
  const { gameState, alice, bob } = createTestGame();
  alice.money = 372;
  alice.bet = { fighterId: "seth-id", size: "medium" };
  settleBets(gameState, gameState.weekFighters[0]);
  expect(alice.money).toBe(372 - 112);
  expect(bob.money).toBe(750);
});

it("pays a winning bet like the original game's own example", () => {
  const { gameState, alice } = createTestGame();
  alice.money = 1000;
  alice.bet = { fighterId: "seth-id", size: "large" };
  settleBets(gameState, gameState.weekFighters[1]);
  expect(alice.money).toBe(1830);
  expect(readMessages(alice)).toContain("Staked $500, paid $1330, up $830.");
});

it.each([
  { hasBet: true, moneyAfterwards: 2782 },
  { hasBet: false, moneyAfterwards: 1700 },
])("pays the winner's manager, with a bet: $hasBet", ({ hasBet, moneyAfterwards }) => {
  const { gameState, alice } = createTestGame();
  const seth = gameState.weekFighters[1];
  seth.publicity = 3;
  signFighterForTest(alice, seth);
  alice.money = 1000;
  alice.bet = hasBet ? { fighterId: "seth-id", size: "large" } : null;
  settleBets(gameState, seth);
  expect(alice.money).toBe(moneyAfterwards);
});

it("gives the extra for publicity on a bet only to the winner's own manager", () => {
  const { gameState, alice, bob } = createTestGame();
  const seth = gameState.weekFighters[1];
  seth.publicity = 5;
  signFighterForTest(alice, seth);
  for (const manager of [alice, bob]) {
    manager.money = 10_000;
    manager.bet = { fighterId: "seth-id", size: "medium" };
  }
  settleBets(gameState, seth);
  // Both share in the fight being bigger, and only Alice gets half her stake extra and the prize.
  expect(bob.money).toBe(7000 + (350 + 50 + 1.2 * 3000) * 1.4);
  expect(alice.money).toBe(7000 + (350 + 50 + 1.7 * 3000) * 1.4 + 900);
  expect(alice.fightMoney?.publicityBonus).toBe(500 + (50 + 0.5 * 3000) * 1.4);
  expect(bob.fightMoney?.publicityBonus).toBe(0);
});

it("returns 90% of the stake after a draw", () => {
  const { gameState, alice } = createTestGame();
  alice.money = 1000;
  alice.bet = { fighterId: "seth-id", size: "large" };
  settleBets(gameState, null);
  expect(alice.money).toBe(950);
});

it("ignores a bet from somebody who ran out of money", () => {
  const { gameState, alice } = createTestGame();
  alice.money = -20;
  alice.bet = { fighterId: "seth-id", size: "large" };
  settleBets(gameState, gameState.weekFighters[1]);
  expect(alice.money).toBe(-20);
});

it.each([
  { numberOfFighters: 2, winnings: 1330 },
  { numberOfFighters: 4, winnings: 1710 },
  { numberOfFighters: 8, winnings: 4940 },
])("pays more in a fight of $numberOfFighters", ({ numberOfFighters, winnings }) => {
  const { gameState, alice } = createTestGame();
  for (let number = 3; number <= numberOfFighters; number += 1) {
    addFighterToFight(gameState, `Fighter${number}`);
  }
  alice.money = 1000;
  alice.bet = { fighterId: "seth-id", size: "large" };
  settleBets(gameState, gameState.weekFighters[1]);
  expect(alice.money).toBe(500 + winnings);
});
