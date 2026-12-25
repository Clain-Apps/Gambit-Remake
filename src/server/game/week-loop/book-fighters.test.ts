import { expect, it } from "vitest";
import { gameSettings } from "../game-settings";
import { setUpGame } from "../game-setup/set-up-game";
import { bookFighters } from "./book-fighters";

function createTestGame() {
  return setUpGame([{ id: "alice-id", name: "Alice" }]);
}

function measureBookedShare(publicity: number): number {
  const gameState = createTestGame();
  const [promoted, ...others] = gameState.fighters;
  promoted.publicity = publicity;
  gameState.weekFighters = others.slice(0, 2);
  const weeks = 20_000;
  let timesBooked = 0;
  for (let week = 0; week < weeks; week += 1) {
    if (bookFighters(gameState, 2).includes(promoted)) timesBooked += 1;
  }
  return timesBooked / weeks;
}

it("books a promoted fighter clearly more often", () => {
  expect(gameSettings.fighterCount).toBe(20);
  expect(measureBookedShare(0)).toBeCloseTo(0.11, 1);
  expect(measureBookedShare(1)).toBeCloseTo(0.29, 1);
  expect(measureBookedShare(3)).toBeGreaterThan(0.46);
  expect(measureBookedShare(3)).toBeLessThan(0.55);
});

it("rests whoever fought last week, and never books the dead", () => {
  const gameState = createTestGame();
  const [first, second, third, fourth, ...others] = gameState.fighters;
  gameState.weekFighters = [first, second];
  first.publicity = 50;
  for (const fighter of others) fighter.isDead = true;
  expect(new Set(bookFighters(gameState, 2))).toEqual(new Set([third, fourth]));

  fourth.isDead = true;
  const booked = bookFighters(gameState, 2);
  expect(new Set(booked).size).toBe(2);
  expect(booked).not.toContain(fourth);

  second.isDead = true;
  third.isDead = true;
  expect(bookFighters(gameState, 2)).toEqual([first]);
});
