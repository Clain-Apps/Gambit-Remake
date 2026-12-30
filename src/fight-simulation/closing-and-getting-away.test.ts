import { describe, expect, it } from "vitest";
import { chooseAction } from "./choose-action";
import { chooseIntention } from "./choose-intention";
import { placeFighters } from "./enter-arena";
import type { FightingFighter } from "./fight-state";
import { lookAround } from "./fighter-awareness";
import { createEntrant } from "./fighters-for-tests";
import { moveFighters } from "./move-fighters";
import { startAction } from "./perform-action";
import { readSituation } from "./read-situation";
import { createSeededChance } from "./seeded-chance";

const now = 3000;

// Two fighters face to face at this distance, each with the other on their mind.
function createMoment(
  distance: number,
  arrange: (thinker: FightingFighter, opponent: FightingFighter) => void = () => {},
) {
  const chance = createSeededChance(1);
  const fighters = placeFighters(
    [createEntrant("Thinker", { intelligence: 10 }), createEntrant("Opponent")],
    chance,
  );
  const [thinker, opponent] = fighters;
  thinker.position = { x: 380, y: 170 };
  thinker.facing = "right";
  opponent.position = { x: 380 + distance, y: 170 };
  opponent.facing = "left";
  thinker.plan = { ...thinker.plan, opponentId: opponent.id };
  opponent.plan = { ...opponent.plan, opponentId: thinker.id };
  arrange(thinker, opponent);
  const state = { now, chance, events: [], fighters };
  lookAround(state);
  return { thinker, opponent, state };
}

describe("standing on top of each other", () => {
  it("steps apart to side by side instead of swinging", () => {
    const { thinker, opponent, state } = createMoment(5);
    const situation = readSituation(thinker, 1, now);
    const { chosen } = chooseAction(thinker, situation, "engage", state.chance);
    expect(["make-room", "look-behind"]).toContain(chosen);

    startAction(thinker, "make-room", 0, now);
    for (let step = 0; step < 100; step += 1) moveFighters(state, 20);
    expect(opponent.position.x - thinker.position.x).toBeGreaterThan(25);
    expect(thinker.facing).toBe("right");
  });
});

describe("swinging at somebody who is backing away", () => {
  it("steps in behind the blow, without turning or walking through them", () => {
    const { thinker, opponent, state } = createMoment(111);
    startAction(thinker, "punch", 0, now);
    for (let step = 0; step < 10; step += 1) moveFighters(state, 20);
    expect(thinker.position.x).toBeGreaterThan(380);
    expect(thinker.position.x).toBeLessThan(opponent.position.x - 25);
    expect(thinker.facing).toBe("right");
  });
});

describe("judging whether there is any getting away", () => {
  function readChanceOfEscaping(arrange: Parameters<typeof createMoment>[1]): number {
    const { thinker, state } = createMoment(40, arrange);
    const situation = readSituation(thinker, 1, now);
    const { choice } = chooseIntention(thinker, situation, now, state.chance);
    return choice.options.find(({ name }) => name === "escape")?.probability ?? 0;
  }

  function hurt(thinker: FightingFighter): void {
    thinker.stamina *= 0.35;
  }

  it("a clever fighter does not run from somebody far quicker", () => {
    const fromSlower = readChanceOfEscaping((thinker, opponent) => {
      hurt(thinker);
      opponent.stats = { ...opponent.stats, fitness: 1, strength: 6 };
    });
    const fromQuicker = readChanceOfEscaping((thinker, opponent) => {
      hurt(thinker);
      opponent.stats = { ...opponent.stats, fitness: 8, aggression: 8, strength: 1 };
    });
    expect(fromSlower).toBeGreaterThan(fromQuicker * 1.5);
  });

  it("nor from a rampage that is already on top of them", () => {
    const { thinker, state } = createMoment(40, (thinker, opponent) => {
      hurt(thinker);
      opponent.rampageEndsAt = now + 4000;
    });
    const situation = readSituation(thinker, 1, now);
    const { choice } = chooseIntention(thinker, situation, now, state.chance);
    const chances = Object.fromEntries(
      choice.options.map(({ name, probability }) => [name, probability]),
    );
    expect(chances.defend).toBeGreaterThan(chances.escape * 2);
  });
});
