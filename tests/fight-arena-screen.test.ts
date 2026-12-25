import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { FightArena } from "@/client/ui/in-game/fight-arena/fight-arena";
import { MoneyResults } from "@/client/ui/in-game/fight-arena/money-results";
import { createPlayerGameView } from "@/server/game/create-player-game-view";
import { aliceId, createTestGame, decide, signFighterForTest } from "@/server/game/game-for-tests";
import { runFightDayStage } from "@/server/game/week-loop/run-fight-day-stage";
import { settleBets } from "@/server/game/week-loop/settle-bets";

// Draws the real screen from what the server really sends. It lives outside src because it needs
// both the client and the server.
it("shows only the fight first, and the result and the money after it", async () => {
  const { gameState, alice } = createTestGame();
  decide(gameState, alice, { kind: "place-bet", fighterId: "seth-id", size: "large" });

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
  expect(duringCountdown).not.toMatch(/wins!|draw!|Your money|Backed by|meter/);
  expect(afterwards).toMatch(/wins!|draw!/);
  expect(afterwards).toContain("Your money");
  expect(afterwards).toMatch(/Your large bet on Seth|got most of your large bet on Seth back/);
  expect(afterwards).toMatch(/You spent.*\$375.*You (won|got back).*You now have/);
});

it("adds up what you spent, what you won and what you have now", () => {
  const { gameState, alice } = createTestGame();
  const seth = gameState.weekFighters[1];
  signFighterForTest(alice, seth);
  alice.money = 1000;
  alice.bet = { fighterId: "seth-id", size: "large" };

  function drawMoney(): string {
    const { fightMoney } = createPlayerGameView(gameState, aliceId).office;
    if (fightMoney === null) throw new Error("The fight is not settled.");
    return renderToStaticMarkup(createElement(MoneyResults, { fightMoney }))
      .replaceAll(/<[^>]*>/g, " ")
      .replaceAll(/\s+/g, " ");
  }

  settleBets(gameState, seth);
  expect(drawMoney()).toContain(
    "Your large bet on Seth won! You spent $500 You won $1,663 Prize for managing Seth $400 Total profit $1,563 You now have $2,563",
  );
  settleBets(gameState, gameState.weekFighters[0]);
  expect(drawMoney()).toContain(
    "Your large bet on Seth lost. You spent $1,282 You won $0 Total loss $1,282 You now have $1,281",
  );
  alice.bet = null;
  settleBets(gameState, gameState.weekFighters[0]);
  expect(drawMoney()).toContain("You did not bet on this fight. You now have $1,281");
});
