import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { FightArena } from "@/client/ui/in-game/fight-arena/fight-arena";
import { createPlayerGameView } from "@/server/game/create-player-game-view";
import { aliceId, createTestGame } from "@/server/game/game-for-tests";
import { runFightDayStage } from "@/server/game/week-loop/run-fight-day-stage";

// Draws the real screen from what the server really sends. It lives outside src because it needs
// both the client and the server.
it("shows only the fight first, and then only who won", async () => {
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
            soundChoice: { isSoundOn: true, onSetSoundOn() {} },
          }),
        ),
      );
    },
    async wait() {},
  });

  const [duringCountdown, afterwards] = screens;
  for (const name of ["Robert", "Seth"]) expect(duringCountdown).toContain(name);
  expect(duringCountdown).not.toMatch(/Wins!|Draw!|Backed by|meter/);
  expect(afterwards).toMatch(/Wins!|Draw!/);
});
