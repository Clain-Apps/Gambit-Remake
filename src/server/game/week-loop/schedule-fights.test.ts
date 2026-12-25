import { expect, it } from "vitest";
import { setUpGame } from "../game-setup/set-up-game";
import { setUpNewWeek } from "./set-up-new-week";

it("holds the fights that were scheduled, and rests everybody for a week in between", () => {
  const gameState = setUpGame([{ id: "alice-id", name: "Alice" }]);
  setUpNewWeek(gameState);
  for (let week = 1; week <= 30; week += 1) {
    const { weekFighters, upcomingFights } = gameState;
    expect(upcomingFights.map(({ weekNumber }) => weekNumber)).toEqual(
      [1, 2, 3, 4].map((weeksAhead) => week + weeksAhead),
    );
    const [nextFight] = upcomingFights;
    expect(nextFight.fighters.some((fighter) => weekFighters.includes(fighter))).toBe(false);
    setUpNewWeek(gameState);
    expect(gameState.weekFighters).toEqual(nextFight.fighters);
  }
});

it("replaces only the fighters who died before their fight", () => {
  const gameState = setUpGame([{ id: "alice-id", name: "Alice" }]);
  setUpNewWeek(gameState);
  const [victim, survivor] = gameState.upcomingFights[1].fighters;
  victim.isDead = true;
  setUpNewWeek(gameState);

  const [fight, fightAfter] = gameState.upcomingFights;
  expect(fight.fighters).toHaveLength(2);
  expect(fight.fighters).toContain(survivor);
  expect(fight.fighters).not.toContain(victim);
  for (const fighter of fight.fighters) {
    expect(gameState.weekFighters).not.toContain(fighter);
    expect(fightAfter.fighters).not.toContain(fighter);
  }
});
