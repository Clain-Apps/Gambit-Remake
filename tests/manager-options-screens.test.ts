import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EvidencePage } from "@/client/ui/in-game/manager-interface/evidence-page";
import { FighterPage } from "@/client/ui/in-game/manager-interface/fighter-page";
import { HowToWinPage } from "@/client/ui/in-game/manager-interface/how-to-win-page";
import { ManagerInterface } from "@/client/ui/in-game/manager-interface/manager-interface";
import { OfficeContext } from "@/client/ui/in-game/manager-interface/office-context";
import { OrderPage } from "@/client/ui/in-game/manager-interface/order-page";
import { createPlayerGameView } from "@/server/game/create-player-game-view";
import {
  addFighterToFight,
  createTestGame,
  giveEvidenceForTest,
  hireForTest,
  type TestGame,
} from "@/server/game/game-for-tests";

// These draw the real screens from what the server really sends Alice. They live outside src because
// they need both the client and the server.
function readText(markup: string): string {
  return markup
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll("&#x27;", "'")
    .replaceAll("&amp;", "&")
    .replaceAll(/\s+/g, " ")
    .trim();
}

function drawPage({ gameState, alice }: TestGame, page: ReactNode): string {
  const office = {
    gameView: createPlayerGameView(gameState, alice.id),
    openPage() {},
    goBack() {},
    sendDecision: async () => ({ isAccepted: true }) as const,
  };
  return renderToStaticMarkup(createElement(OfficeContext, { value: office }, page));
}

function drawHome({ gameState, alice }: TestGame): string {
  return renderToStaticMarkup(
    createElement(ManagerInterface, {
      gameView: createPlayerGameView(gameState, alice.id),
      onSetReady() {},
      onSendCommand: async () => ({ isAccepted: true }) as const,
    }),
  );
}

function findSubmitButton(markup: string): string {
  return markup.match(/<button type="submit"[^>]*>[^<]*/)?.[0] ?? "";
}

describe("home view", () => {
  it.each([2, 4, 10])("offers three bets on each of %i fighters", (fighterCount) => {
    const game = createTestGame();
    for (let number = 3; number <= fighterCount; number += 1) {
      addFighterToFight(game.gameState, `Fighter${number}`);
    }
    const markup = drawHome(game);
    expect(markup.match(/ bet on /g)).toHaveLength(fighterCount * 3);
    expect(markup).toContain('aria-label="Place medium bet on Seth, about $225"');
  });

  it("shows the way to evidence only when there is some", () => {
    const game = createTestGame();
    expect(readText(drawHome(game))).not.toContain("Evidence");
    giveEvidenceForTest(game.alice, game.bob);
    expect(readText(drawHome(game))).toContain("Evidence (1)");
    expect(readText(drawPage(game, createElement(EvidencePage)))).toContain("Seen in the act.");
  });

  it("offers to cancel only the bet you have", () => {
    const game = createTestGame();
    expect(drawHome(game)).not.toContain('aria-label="Cancel');
    const [, seth] = game.gameState.weekFighters;
    game.alice.bet = { fighterId: seth.id, size: "medium" };
    const markup = drawHome(game);
    expect(markup.match(/aria-label="Cancel/g)).toHaveLength(1);
    expect(markup).toContain('aria-label="Cancel medium bet on Seth, about $225"');
    expect(markup).toContain('aria-label="Change to large bet on Seth, about $375"');
  });

  it("lists job seekers by role, without their names", () => {
    const game = createTestGame();
    const { jobSeekers } = createPlayerGameView(game.gameState, game.alice.id).office;
    const classifieds = drawHome(game).match(/aria-label="Classifieds".*?<\/ul>/)?.[0] ?? "";
    expect(classifieds).toContain('aria-label="Listing 1: ');
    for (const { name } of jobSeekers) {
      expect(classifieds).not.toContain(name);
    }
  });

  it("shows your staff on the clipboard, with the actions they have left", () => {
    const game = createTestGame();
    hireForTest(game.alice, "Jake", "Trainer");
    expect(drawHome(game)).toContain("Jake, Trainer, 1 action left");
  });
});

describe("fighter record", () => {
  it("tells a known zero, an older fact and an unknown apart", () => {
    const game = createTestGame();
    const seth = game.gameState.weekFighters[1];
    game.gameState.weekNumber = 3;
    game.alice.fighterFacts.set(seth.id, { publicity: { value: 0, observedInWeek: 1 } });
    const markup = drawPage(game, createElement(FighterPage, { fighterId: seth.id }));
    expect(readText(markup)).toMatch(/Publicity 0.*week 1/);
    expect(readText(markup)).toContain("Strength Unknown");
  });
});

describe("giving an order", () => {
  it("reads the same whether it was started from the fighter or from the trainer", () => {
    const game = createTestGame();
    const jakeId = hireForTest(game.alice, "Jake", "Trainer");
    const sethId = game.gameState.weekFighters[1].id;
    const order = { abilityName: "train-fighter", initialTargetId: sethId } as const;
    const markup = drawPage(
      game,
      createElement(OrderPage, { ...order, initialPerformerId: jakeId }),
    );
    expect(findSubmitButton(markup)).toContain("Train Seth with Jake");
    expect(findSubmitButton(markup)).not.toContain("disabled");
  });

  it("never chooses between several people", () => {
    const game = createTestGame();
    hireForTest(game.alice, "Jake", "Trainer");
    const sethId = game.gameState.weekFighters[1].id;
    const markup = drawPage(
      game,
      createElement(OrderPage, { abilityName: "train-fighter", initialTargetId: sethId }),
    );
    expect(findSubmitButton(markup)).toContain("disabled");
    expect(readText(markup)).toContain("Choose who does this.");
  });

  it("fills in the only person who can do it, and says so", () => {
    const game = createTestGame();
    hireForTest(game.alice, "Vic", "Thug");
    const sethId = game.gameState.weekFighters[1].id;
    const markup = drawPage(
      game,
      createElement(OrderPage, { abilityName: "guard-fighter", initialTargetId: sethId }),
    );
    expect(readText(markup)).toContain("Only Vic can do this now.");
    expect(findSubmitButton(markup)).toContain("Guard Seth with Vic");
  });

  it("admits when the placeholder fight ignores the result", () => {
    const page = createElement(OrderPage, { abilityName: "train-fighter" });
    expect(readText(drawPage(createTestGame(), page))).toContain("do not change the odds");
  });
});

describe("how to win", () => {
  it("shows three routes and says which week they open", () => {
    const text = readText(drawPage(createTestGame(), createElement(HowToWinPage)));
    for (const route of ["Wealth Victory", "Sinister Victory", "Domination Victory"]) {
      expect(text).toContain(route);
    }
    expect(text.match(/Opens in week 15\. It is week 1\./g)).toHaveLength(3);
    expect(text).not.toContain("Attempt a");
  });

  it("opens a Wealth Victory once its conditions are met, and giving up stays separate", () => {
    const game = createTestGame();
    game.gameState.weekNumber = 15;
    game.alice.money = 12_000;
    hireForTest(game.alice, "Lee", "Lawyer");
    const text = readText(drawPage(game, createElement(HowToWinPage)));
    expect(text).toContain("Attempt a Wealth Victory");
    expect(text).not.toContain("Attempt a Sinister Victory");
    expect(text).toContain("You can only give up once you have no money left");
  });
});
