import { afterEach, expect, it, vi } from "vitest";
import { playNowAndThen } from "./play-now-and-then";

const nod = [
  [0, 0],
  [85, 1],
  [177, 2],
  [462, 1],
  [570, 0],
] as const;

function createPlayer() {
  return playNowAndThen({
    sequences: [nod],
    restingValue: 0,
    shortestRest: 1000,
    longestRest: 2000,
  });
}

afterEach(() => vi.restoreAllMocks());

it("rests, plays a sequence step by step, and returns to rest", () => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  const player = createPlayer();
  expect(player.advance(999)).toBe(0);
  const shown = Array.from({ length: 60 }, () => player.advance(10));
  expect(shown.filter((value, index) => value !== shown[index - 1])).toEqual([0, 1, 2, 1, 0]);
  expect(player.advance(900)).toBe(0);
  expect(player.advance(200)).toBe(1);
});

it("waits a different time before each sequence", () => {
  const random = vi.spyOn(Math, "random").mockReturnValue(0.5);
  const player = createPlayer();
  random.mockReturnValue(0);
  expect(player.advance(1400)).toBe(0);
  expect(player.advance(200)).toBe(1);
});

it("stops at once when told to rest", () => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  const player = createPlayer();
  expect(player.advance(1200)).toBe(2);
  player.rest();
  expect(player.advance(10)).toBe(0);
});
