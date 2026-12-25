import { expect, it } from "vitest";
import { createPlayerGameView } from "./create-player-game-view";
import { aliceId, bobId, createTestGame, decide, signFighterForTest } from "./game-for-tests";

it("shows fighters' names, and hides their facts until they are learned", () => {
  const { gameState } = createTestGame();
  const view = createPlayerGameView(gameState, aliceId);
  expect(view.weekFighters).toEqual([
    { id: "robert-id", name: "Robert", portrait: gameState.weekFighters[0].portrait, publicity: 0 },
    { id: "seth-id", name: "Seth", portrait: gameState.weekFighters[1].portrait, publicity: 0 },
  ]);
  for (const fighter of view.office.fighters) expect(fighter.facts).toEqual({});
});

it("only lets a manager know of fighters who are on the schedule or looked for work", () => {
  const { gameState } = createTestGame();
  const { office } = createPlayerGameView(gameState, aliceId);
  const { weekFighters, upcomingFights, jobSeekers } = gameState;
  const publicIds = [
    ...weekFighters,
    ...upcomingFights.flatMap(({ fighters }) => fighters),
    ...jobSeekers.filter(({ kind }) => kind === "fighter"),
  ].map(({ id }) => id);
  const knownIds = office.fighters.map(({ id }) => id);
  // Robert and Seth took the places of the two who were drawn for this week.
  expect(knownIds.filter((id) => !publicIds.includes(id)).length).toBeLessThanOrEqual(2);
  expect(knownIds).toEqual(expect.arrayContaining(publicIds));
});

it("reveals who backed whom on fight day, but not the amount", () => {
  const { gameState, alice } = createTestGame();
  decide(gameState, alice, { kind: "place-bet", fighterId: "seth-id", size: "large" });
  gameState.weekStage = "fight-day";
  expect(createPlayerGameView(gameState, bobId).revealedBets).toEqual([
    { playerId: aliceId, fighterId: "seth-id", size: "large" },
  ]);
});

it("shows a manager everything about their own fighter, under the same id as in the fight", () => {
  const { gameState, alice } = createTestGame();
  const seth = gameState.weekFighters[1];
  signFighterForTest(alice, seth);
  const record = createPlayerGameView(gameState, aliceId).office.fighters.filter(
    ({ id }) => id === "seth-id",
  );
  expect(record).toHaveLength(1);
  expect(record[0].isYours).toBe(true);
  expect(record[0].facts.strength).toEqual({ value: seth.strength, observedInWeek: 1 });
  expect(record[0].facts.managerName?.value).toBe("Alice");
});
