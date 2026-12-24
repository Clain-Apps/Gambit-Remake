import { expect, it } from "vitest";
import { createGameDisplayView } from "./create-game-display-view";
import { createPlayerGameView } from "./create-player-game-view";
import {
  aliceId,
  bobId,
  createTestGame,
  hireForTest,
  signFighterForTest,
  type TestGame,
} from "./game-for-tests";

function finishTestGame(): TestGame {
  const game = createTestGame();
  const { gameState, alice, bob } = game;
  const [robert, seth] = gameState.weekFighters;
  gameState.fighters = [robert, seth];
  signFighterForTest(bob, seth);
  hireForTest(bob, "Lee", "Lawyer", 3);
  hireForTest(bob, "Hal", "Hitman", 2);
  alice.money = 9000;
  bob.money = 100;
  bob.loan = { debt: 80, paidBackThisWeek: 0, isNew: false, weeksOverdue: 0 };
  gameState.victory = { kind: "wealth", playerId: bobId, playerName: "Bob" };
  gameState.weekStage = "game-over";
  return game;
}

it("puts the winner first, and tells everybody how each manager was doing", () => {
  const { gameState } = finishTestGame();
  const results = createPlayerGameView(gameState, aliceId).results;
  expect(results?.managers).toMatchObject([
    { name: "Bob", money: 100, debt: 80, lawyerSkill: 3, strength: 4, numberOfFighters: 1 },
    { name: "Alice", money: 9000, debt: 0, lawyerSkill: 0, strength: 0, numberOfFighters: 0 },
  ]);
  expect(results?.fighters.map(({ name, managerId }) => [name, managerId])).toEqual([
    ["Seth", bobId],
    ["Robert", null],
  ]);
});

it("shows the room exactly what it shows the players", () => {
  const { gameState } = finishTestGame();
  expect(createGameDisplayView(gameState)).toMatchObject({
    weekStage: "game-over",
    victory: gameState.victory,
    results: createPlayerGameView(gameState, aliceId).results,
  });
});

it("keeps everything hidden until the game is over", () => {
  const { gameState } = finishTestGame();
  gameState.weekStage = "fight-day";
  expect(createPlayerGameView(gameState, aliceId).results).toBeNull();
});
