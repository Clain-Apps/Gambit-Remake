import { afterEach, expect, it, vi } from "vitest";
import { setUpGame } from "../game-setup/set-up-game";
import { writeNewspapers } from "../write-newspapers";
import { setUpNewWeek } from "./set-up-new-week";

afterEach(() => vi.restoreAllMocks());

function playWeeks(numberOfWeeks: number, chance?: number) {
  const gameState = setUpGame([{ id: "alice-id", name: "Alice" }]);
  if (chance !== undefined) vi.spyOn(Math, "random").mockReturnValue(chance);
  const weeks = Array.from({ length: numberOfWeeks }, () => {
    setUpNewWeek(gameState);
    return {
      fighterCount: new Set(gameState.weekFighters).size,
      isAnnounced: writeNewspapers(gameState).some(({ headline }) => headline === "Battle royale!"),
    };
  });
  return weeks;
}

it("puts more fighters in the fight as the weeks go by", () => {
  const fighterCounts = playWeeks(16).map(({ fighterCount }) => fighterCount);
  expect(fighterCounts).toEqual([2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4]);
});

it("announces a battle royale the week before, and never holds two in a row", () => {
  const weeks = playWeeks(20, 0);
  expect(weeks.slice(14).map(({ isAnnounced }) => isAnnounced)).toEqual([
    false,
    true,
    false,
    true,
    false,
    true,
  ]);
  expect(weeks.slice(14).map(({ fighterCount }) => fighterCount)).toEqual([4, 4, 8, 4, 8, 4]);
});

it("holds one about every sixth week", () => {
  const weeks = playWeeks(3000).slice(20);
  const share = weeks.filter(({ fighterCount }) => fighterCount === 8).length / weeks.length;
  expect(share).toBeGreaterThan(0.13);
  expect(share).toBeLessThan(0.2);
});
