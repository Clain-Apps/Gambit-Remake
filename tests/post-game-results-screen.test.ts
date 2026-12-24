import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { GameOnDisplay } from "@/client/ui/game-display/game-on-display";
import { createGameDisplayView } from "@/server/game/create-game-display-view";
import { bobId, createTestGame, signFighterForTest } from "@/server/game/game-for-tests";

// Draws the real screen from what the server really sends.
it("shows who won, every manager's money and every fighter's hidden numbers", () => {
  const { gameState, bob } = createTestGame();
  const [robert] = gameState.weekFighters;
  signFighterForTest(bob, robert);
  Object.assign(robert, { numberOfFights: 12, numberOfWins: 11 });
  bob.money = 4321;
  gameState.victory = { kind: "wealth", playerId: bobId, playerName: "Bob" };
  gameState.weekStage = "game-over";

  const view = createGameDisplayView(gameState);
  const screen = renderToStaticMarkup(createElement(GameOnDisplay, { view, onReturnToLobby() {} }));
  for (const words of ["Bob wins", "$4,321", "11/12", "Strength", "Back to the lobby"])
    expect(screen).toContain(words);
  for (const { name } of gameState.fighters) expect(screen).toContain(name);
});
