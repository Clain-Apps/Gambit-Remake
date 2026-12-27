import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { GameOnDisplay } from "@/client/ui/game-display/game-on-display";
import { pictureFighter } from "@/client/ui/in-game/fighter-art/picture-fighter";
import { newsScenes } from "@/client/ui/in-game/pre-fight-news/news-scenes";
import { PreFightNews } from "@/client/ui/in-game/pre-fight-news/pre-fight-news";
import { createGameDisplayView } from "@/server/game/create-game-display-view";
import { createPlayerGameView } from "@/server/game/create-player-game-view";
import { aliceId, createTestGame } from "@/server/game/game-for-tests";
import { publishFighterNews } from "@/server/game/publish-news";
import { runPreFightNewsStage } from "@/server/game/week-loop/run-pre-fight-news-stage";
import { fighterNewsEvents } from "@/shared-types/game/newspaper";

// Draws the real screens from what the server really sends.
it.each(fighterNewsEvents)(
  "prints %s the same on a phone and on the shared screen",
  async (event) => {
    const { gameState } = createTestGame();
    const seth = gameState.weekFighters[1];
    // The layered pictures are all in the page as soon as it is drawn.
    seth.portrait = { ...seth.portrait, generation: "layered" };
    publishFighterNews(gameState, event, seth);

    const screens: string[][] = [];
    await runPreFightNewsStage(gameState, {
      announceGameState() {
        const { newspaper, weekNumber } = createPlayerGameView(gameState, aliceId);
        if (newspaper === null) throw new Error("There is no newspaper to show.");
        const view = createGameDisplayView(gameState);
        screens.push([
          renderToStaticMarkup(createElement(PreFightNews, { newspaper, weekNumber })),
          renderToStaticMarkup(createElement(GameOnDisplay, { view, onReturnToLobby() {} })),
        ]);
      },
      async wait() {},
    });

    expect(screens).toHaveLength(1);
    const [onPhone, onDisplay] = screens[0];
    expect(readNewspaper(onDisplay)).toBe(readNewspaper(onPhone));
    const { background, fighter, guard } = newsScenes[event];
    const pictures = [background, guard?.picture].flatMap((image) => image?.attributes.src ?? []);
    if (fighter) {
      const { layers } = pictureFighter(seth.portrait, fighter.frame, fighter.condition);
      pictures.push(...layers.map(({ image }) => image.attributes.src));
    }
    for (const words of ["Seth", "Week 1", ...pictures]) expect(onPhone).toContain(words);
  },
);

// Without what the screen puts around it.
function readNewspaper(screen: string): string {
  return screen.slice(screen.indexOf("<section"), screen.lastIndexOf("</section>"));
}
