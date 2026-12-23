import { expect, it } from "vitest";
import { placeFighters } from "./enter-arena";
import type { FightState } from "./fight-state";
import { lookAround } from "./fighter-awareness";
import { createEntrant } from "./fighters-for-tests";
import { readSituation } from "./read-situation";
import { createSeededChance } from "./seeded-chance";

// The watcher stands between an opponent in front and one behind.
function createWatchedFight(intelligence: number) {
  const chance = createSeededChance(1);
  const fighters = placeFighters(
    [createEntrant("Watcher", { intelligence }), createEntrant("Front"), createEntrant("Behind")],
    chance,
  );
  const [watcher, front, behind] = fighters;
  watcher.position = { x: 390, y: 170 };
  front.position = { x: 460, y: 170 };
  behind.position = { x: 320, y: 170 };
  watcher.facing = "right";
  const state: FightState = { now: 0, chance, events: [], fighters };
  return { state, watcher, front, behind };
}

it("does not know about an opponent behind until it has looked", () => {
  const { state, watcher, front, behind } = createWatchedFight(5);
  lookAround(state);
  expect([...watcher.memory.keys()]).toEqual([front.id]);
  expect(readSituation(watcher, 2, 0).surrounded).toBe(0);

  watcher.facing = "left";
  lookAround(state);
  expect(watcher.memory.has(behind.id)).toBe(true);
  watcher.facing = "right";
  lookAround(state);
  expect(readSituation(watcher, 2, 0).surrounded).toBeGreaterThan(0.3);
});

it("remembers where somebody was, not where they went", () => {
  const { state, watcher, behind } = createWatchedFight(5);
  watcher.facing = "left";
  lookAround(state);
  watcher.facing = "right";
  behind.position = { x: 100, y: 170 };
  state.now = 1000;
  lookAround(state);
  expect(watcher.memory.get(behind.id)).toMatchObject({
    isInSight: false,
    seenAt: 0,
    position: { x: 320, y: 170 },
  });
});

it("is lost sooner by a fighter who is not clever", () => {
  const isStillRemembered = [1, 9].map((intelligence) => {
    const { state, watcher, behind } = createWatchedFight(intelligence);
    watcher.facing = "left";
    lookAround(state);
    watcher.facing = "right";
    state.now = 5000;
    lookAround(state);
    return watcher.memory.has(behind.id);
  });
  expect(isStillRemembered).toEqual([false, true]);
});
