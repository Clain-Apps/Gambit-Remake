import { expect, it } from "vitest";
import {
  blenderFighters,
  fighterGenerations,
  type FighterModelChoice,
} from "@/shared-types/game/fighter-look";
import { createTestGame } from "./game-for-tests";
import { gameSettings } from "./game-settings";
import { setUpGame } from "./game-setup/set-up-game";

function dealFighters(fighterModels: FighterModelChoice) {
  const { gameState } = createTestGame();
  const players = gameState.managers.map(({ id, name }) => ({
    id,
    name,
    chosenManager: undefined,
  }));
  return setUpGame(players, fighterModels).fighters;
}

it("gives every fighter the newest generation of fighter art in a latest game", () => {
  const generations = new Set(dealFighters("latest").map(({ portrait }) => portrait.generation));

  expect([...generations]).toEqual([fighterGenerations.at(-1)]);
});

it("shares all the generations of fighter art evenly over the pool in a legacy game", () => {
  const fighters = dealFighters("legacy");
  const counts = fighterGenerations.map(
    (generation) => fighters.filter(({ portrait }) => portrait.generation === generation).length,
  );

  expect(fighters).toHaveLength(gameSettings.fighterCount);
  expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
});

it("shares the Blender fighters evenly over the pool", () => {
  const fighters = dealFighters("latest");
  const counts = blenderFighters.map(
    (character) => fighters.filter(({ portrait }) => portrait.character === character).length,
  );

  expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
});
