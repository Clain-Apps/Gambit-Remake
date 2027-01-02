import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { FightArena } from "@/client/ui/in-game/fight-arena/fight-arena";
import { createPlayerGameView } from "@/server/game/create-player-game-view";
import { aliceId, createTestGame, type TestGame } from "@/server/game/game-for-tests";
import { runFightDayStage } from "@/server/game/week-loop/run-fight-day-stage";

// Draws the real screen from what the server really sends. It lives outside src because it needs
// both the client and the server.
it("shows who won only once the fight is over", async () => {
  const { gameState } = createTestGame();

  const screens: string[] = [];
  await runFightDayStage(gameState, {
    announceGameState() {
      const gameView = createPlayerGameView(gameState, aliceId);
      if (gameView.fight === null) throw new Error("There is no fight to show.");
      screens.push(
        renderToStaticMarkup(
          createElement(FightArena, {
            fight: gameView.fight,
            gameView,
          }),
        ),
      );
    },
    async wait() {},
  });

  const [duringCountdown, afterwards] = screens;
  for (const name of ["Robert", "Seth"]) expect(duringCountdown).toContain(name);
  expect(duringCountdown).not.toMatch(/Wins!|Draw!/);
  expect(afterwards).toMatch(/Wins!|Draw!/);
});

// The first thing that is shown on fight day, as the words on the screen.
async function readFightDay({ gameState }: TestGame): Promise<string> {
  const screens: string[] = [];
  await runFightDayStage(gameState, {
    announceGameState() {
      const gameView = createPlayerGameView(gameState, aliceId);
      if (gameView.fight === null) throw new Error("There is no fight to show.");
      screens.push(
        renderToStaticMarkup(createElement(FightArena, { fight: gameView.fight, gameView })),
      );
    },
    async wait() {},
  });
  return screens[0].replaceAll(/<[^>]+>/g, " ").replaceAll(/\s+/g, " ");
}

it("shows every manager's bet, and who has none", async () => {
  const game = createTestGame();
  game.bob.bet = { fighterId: "seth-id", size: "large" };

  const words = await readFightDay(game);
  expect(words).toContain("You No bet");
  expect(words).toContain("Bob Large on Seth");
});

it("shows what this player knows about a fighter, and how many weeks ago they learned it", async () => {
  const game = createTestGame();
  game.gameState.weekNumber = 5;
  game.alice.fighterFacts.set("robert-id", {
    strength: { value: 73, observedInWeek: 2 },
    fitness: { value: 64, observedInWeek: 5 },
  });

  const words = await readFightDay(game);
  expect(words).toContain("Strength 73 3w ago");
  expect(words).toContain("Fitness 64 now");
});

it("never shows a stat that only a rival knows", async () => {
  const game = createTestGame();
  game.bob.fighterFacts.set("robert-id", { strength: { value: 9173, observedInWeek: 1 } });

  const words = await readFightDay(game);
  expect(words).not.toContain("9173");
  expect(words).toContain("Strength ? unknown");
});
