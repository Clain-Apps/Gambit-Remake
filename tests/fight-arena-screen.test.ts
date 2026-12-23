import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { FightArena } from "@/client/ui/in-game/fight-arena/fight-arena";
import { createPlayerGameView } from "@/server/game/create-player-game-view";
import { aliceId, createTestGame, decide } from "@/server/game/game-for-tests";
import { runFightDayStage } from "@/server/game/week-loop/run-fight-day-stage";

// Draws the real screen from what the server really sends. It lives outside src because it needs
// both the client and the server.
it("shows the fight and the bets first, and the result and the money after it", async () => {
  const { gameState, alice } = createTestGame();
  decide(gameState, alice, { kind: "place-bet", fighterId: "seth-id", size: "large" });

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

  const [duringCountdown, afterwards] = screens;
  for (const name of ["Robert", "Seth"]) expect(duringCountdown).toContain(name);
  expect(duringCountdown).toContain("Backed by Alice (large)");
  expect(duringCountdown).not.toMatch(/wins!|draw!|Your money/);
  expect(afterwards).toMatch(/wins!|draw!/);
  expect(afterwards).toContain("Your money");
  expect(afterwards).toContain("Your large bet on Seth");
});
