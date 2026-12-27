import { expect, it } from "vitest";
import { fighterGenerations } from "@/shared-types/game/fighter-look";
import { createTestGame } from "./game-for-tests";
import { gameSettings } from "./game-settings";
import { setUpGame } from "./game-setup/set-up-game";

it("shares the generations of fighter art evenly over the pool", () => {
  const { gameState } = createTestGame();
  const players = gameState.managers.map(({ id, name }) => ({
    id,
    name,
    chosenManager: undefined,
  }));
  const { fighters } = setUpGame(players);
  const counts = fighterGenerations.map(
    (generation) => fighters.filter(({ portrait }) => portrait.generation === generation).length,
  );

  expect(fighters).toHaveLength(gameSettings.fighterCount);
  expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
});
