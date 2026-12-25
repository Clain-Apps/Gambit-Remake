import { expect, it } from "vitest";
import { fighterNewsEvents } from "@/shared-types/game/newspaper";
import { createTestGame } from "./game-for-tests";
import { publishFighterNews, publishManagerNews } from "./publish-news";
import { writeNewspapers } from "./write-newspapers";

it("gives each fighter one newspaper, and counts what happened more than once", () => {
  const { gameState } = createTestGame();
  const [robert, seth] = gameState.weekFighters;
  publishFighterNews(gameState, "fighter-trained", seth);
  publishFighterNews(gameState, "guarded-from-assault", robert);
  publishFighterNews(gameState, "fighter-trained", seth);
  publishFighterNews(gameState, "fighter-assaulted", seth);
  publishManagerNews(gameState, "manager-retired", "Bob retires", "Bob has gone.");

  const newspapers = writeNewspapers(gameState);
  expect(newspapers.map(({ headline }) => headline)).toEqual([
    "Seth attacked",
    "Guard blocks attack",
    "Bob retires",
  ]);
  expect(newspapers[0].reports.map(({ event }) => event)).toEqual([
    "fighter-trained",
    "fighter-assaulted",
  ]);
  expect(newspapers[0].reports[0].message).toContain("Two sessions");
  expect(newspapers[2].fighter).toBeNull();
});

it("keeps fighters who look and are called the same apart", () => {
  const { gameState } = createTestGame();
  const [robert, seth] = gameState.weekFighters;
  Object.assign(robert, { name: seth.name, portrait: seth.portrait });
  publishFighterNews(gameState, "fighter-sick", robert);
  publishFighterNews(gameState, "fighter-doped", seth);
  expect(writeNewspapers(gameState).map(({ fighter }) => fighter?.id)).toEqual([
    robert.id,
    seth.id,
  ]);
});

it("has words for everything that can happen to a fighter, once or twice", () => {
  const { gameState } = createTestGame();
  const [robert, seth] = gameState.weekFighters;
  for (const event of fighterNewsEvents) {
    publishFighterNews(gameState, event, robert);
    publishFighterNews(gameState, event, seth);
    publishFighterNews(gameState, event, seth);
  }
  const [once, twice] = writeNewspapers(gameState);
  expect(once.reports).toHaveLength(fighterNewsEvents.length);
  expect(twice.reports).toHaveLength(fighterNewsEvents.length);
  for (const { message } of once.reports) expect(message).toContain("Robert");
  for (const { message } of twice.reports) expect(message).toContain("Seth");
});

it("ends with what the publicity of the living fighters does for the fight", () => {
  const { gameState } = createTestGame();
  const [robert, seth] = gameState.weekFighters;
  robert.publicity = 1;
  seth.publicity = 3;
  expect(writeNewspapers(gameState).at(-1)).toMatchObject({
    headline: "Seth draws the crowds",
    reports: [
      {
        message:
          "Seth (publicity 3) and Robert (publicity 1) have raised the stakes. This fight pays 20% more, whoever wins.",
      },
    ],
  });
  seth.isDead = true;
  expect(writeNewspapers(gameState).at(-1)?.reports[0].message).toContain("pays 5% more");
});
