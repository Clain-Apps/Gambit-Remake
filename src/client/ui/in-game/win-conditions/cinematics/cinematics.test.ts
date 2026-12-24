import { describe, expect, it } from "vitest";
import { cinematicSeconds } from "@/shared-game-rules/cinematic-lengths";
import type { VictoryAttempt } from "@/shared-types/game/win-conditions";
import { findShotIndex } from "./cinematic";
import { createSinisterCinematic } from "./create-sinister-cinematic";
import { createTournamentOpening } from "./create-tournament-cinematics";
import { createWealthCinematic } from "./create-wealth-cinematic";

const caller = { id: "vesper", name: "Vesper", portrait: "manager-02" } as const;
const rivals = Array.from({ length: 5 }, (_, index) => ({
  id: `rival-${index}`,
  name: `Rival ${index}`,
  portrait: "manager-01" as const,
}));

function createAttempt(numberOfRivals: number, isSuccessful: boolean): VictoryAttempt {
  return {
    id: "one",
    kind: "sinister",
    caller,
    rivals: rivals.slice(0, numberOfRivals),
    isSuccessful,
  };
}

describe.each([
  { name: "sinister", create: createSinisterCinematic, splitsAt: 8.55 },
  { name: "wealth", create: createWealthCinematic, splitsAt: 10 },
] as const)("the $name cinematic", ({ name, create, splitsAt }) => {
  it.each([0, 1, 2, 5])(
    "plays in order and ends on the result with %i rivals",
    (numberOfRivals) => {
      for (const isSuccessful of [true, false]) {
        const { shots } = create(createAttempt(numberOfRivals, isSuccessful));
        const times = shots.map(({ startsAt }) => startsAt);
        expect(times).toEqual(times.toSorted((one, other) => one - other));
        expect(shots[0].startsAt).toBe(0);
        expect(shots.at(-1)?.caption?.kind).toBe("title");
        expect(times.at(-1)).toBeLessThan(cinematicSeconds[name] - 2);
      }
    },
  );

  it("does not give the result away before the turn", () => {
    const [won, failed] = [true, false].map((isSuccessful) =>
      create(createAttempt(3, isSuccessful))
        .shots.filter(({ startsAt }) => startsAt < splitsAt)
        .map(({ startsAt, caption }) => ({ startsAt, caption })),
    );
    expect(won).toEqual(failed);
  });
});

it("names every fighter and their manager when the tournament opens", () => {
  const fighters = rivals.map((manager, index) => ({
    id: `fighter-${index}`,
    name: `Fighter ${index}`,
    portrait: null,
    physique: { size: 2, tone: 2 },
    manager,
  }));
  const { shots } = createTournamentOpening({
    host: caller,
    matches: [
      { round: "quarter-final", fighters: [fighters[0], fighters[1]], winnerId: null },
      { round: "quarter-final", fighters: [null, fighters[2]], winnerId: null },
      { round: "semi-final", fighters: [null, null], winnerId: null },
    ],
  });
  const captions = JSON.stringify(shots.map(({ caption }) => caption));
  for (const index of [0, 1, 2]) {
    expect(captions).toContain(`Fighter ${index}`);
    expect(captions).toContain(`Fights for Rival ${index}`);
  }
});

it("finds the shot for a moment", () => {
  const { shots } = createSinisterCinematic(createAttempt(1, true));
  expect(findShotIndex(shots, -1)).toBe(0);
  expect(findShotIndex(shots, 5)).toBe(shots.findIndex(({ startsAt }) => startsAt === 5));
  expect(findShotIndex(shots, 60)).toBe(shots.length - 1);
});
