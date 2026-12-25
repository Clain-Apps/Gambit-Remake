import { expect, it } from "vitest";
import { gameSettings } from "../game-settings";
import { setUpGame } from "../game-setup/set-up-game";
import { bookFighters } from "./book-fighters";

function createFighters() {
  return setUpGame([{ id: "alice-id", name: "Alice" }]).fighters;
}

function measureBookedShare(publicity: number): number {
  const fighters = createFighters();
  const [promoted, ...others] = fighters;
  promoted.publicity = publicity;
  const resting = others.slice(0, 2);
  const weeks = 20_000;
  let timesBooked = 0;
  for (let week = 0; week < weeks; week += 1) {
    if (bookFighters({ fighters, resting, fighterCount: 2 }).includes(promoted)) timesBooked += 1;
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

it("rests whoever fights too shortly before or after, and never books the dead", () => {
  const fighters = createFighters();
  const [first, second, third, fourth, ...others] = fighters;
  const resting = [first, second];
  first.publicity = 50;
  for (const fighter of others) fighter.isDead = true;
  expect(new Set(bookFighters({ fighters, resting, fighterCount: 2 }))).toEqual(
    new Set([third, fourth]),
  );

  // Smaller, rather than with somebody who should rest.
  expect(new Set(bookFighters({ fighters, resting, fighterCount: 3 }))).toEqual(
    new Set([third, fourth]),
  );

  fourth.isDead = true;
  const booked = bookFighters({ fighters, resting, fighterCount: 2 });
  expect(new Set(booked).size).toBe(2);
  expect(booked).not.toContain(fourth);

  second.isDead = true;
  third.isDead = true;
  expect(bookFighters({ fighters, resting, fighterCount: 2 })).toEqual([first]);
});
