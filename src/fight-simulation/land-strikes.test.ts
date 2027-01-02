import { describe, expect, it } from "vitest";
import type { FighterStats } from "./fight-state";
import { placeFighters } from "./enter-arena";
import type { FightingFighter, FightState } from "./fight-state";
import { calculateStaminaCeiling, happensSkillfully, skillfulMoves } from "./fighter-capabilities";
import { createEntrant } from "./fighters-for-tests";
import { landStrikes, stunRules, weighAnswers } from "./land-strikes";
import { startAction } from "./perform-action";
import { createSeededChance } from "./seeded-chance";

// Three fighters in a row, all within reach of the one in the middle.
function createCloseFight(): FightState & Record<"left" | "middle" | "right", FightingFighter> {
  const chance = createSeededChance(1);
  const entrants = ["Left", "Middle", "Right"].map((name) => createEntrant(name));
  const fighters = placeFighters(entrants, chance);
  const [left, middle, right] = fighters;
  fighters.forEach((fighter, index) => {
    fighter.position = { x: 350 + index * 60, y: 170 };
    fighter.facing = "right";
  });
  right.facing = "left";
  return { now: 1000, chance, events: [], fighters, left, middle, right };
}

describe("attacks that land at the same instant", () => {
  it("both count, so two fighters can knock each other out", () => {
    const fight = createCloseFight();
    const { left, middle } = fight;
    middle.facing = "left";
    for (const fighter of [left, middle]) {
      fighter.stamina = 0.1;
      startAction(fighter, "punch", 0, 0);
    }
    landStrikes(fight, [
      { attacker: left, kind: "punch", targetId: middle.id },
      { attacker: middle, kind: "punch", targetId: left.id },
    ]);
    expect([left.isKnockedOut, middle.isKnockedOut]).toEqual([true, true]);
  });

  it("add up, whatever order they are listed in", () => {
    const damage = [false, true].map((isReversed) => {
      const fight = createCloseFight();
      const { left, middle, right } = fight;
      const before = middle.stamina;
      startAction(middle, "kick", 0, 0);
      const strikes = [left, right].map((attacker) => ({
        attacker,
        kind: "punch" as const,
        targetId: middle.id,
      }));
      landStrikes(fight, isReversed ? strikes.toReversed() : strikes);
      return before - middle.stamina;
    });
    expect(damage[0]).toBeCloseTo(2 * (0.5 + 3 * 0.3));
    expect(damage[1]).toBeCloseTo(damage[0]);
  });
});

it("cannot be answered from behind, and tells the target who is there", () => {
  const fight = createCloseFight();
  const { left, middle } = fight;
  startAction(middle, "guard", 0, 0);
  landStrikes(fight, [{ attacker: left, kind: "punch", targetId: middle.id }]);
  expect(fight.events[0].kind).toBe("punch-landed");
  expect(middle.memory.has(left.id)).toBe(true);
});

it("interrupts whatever the target was doing", () => {
  const fight = createCloseFight();
  const { left, middle } = fight;
  startAction(middle, "kick", 0, 0);
  landStrikes(fight, [{ attacker: left, kind: "punch", targetId: middle.id }]);
  expect(middle.activity.name).toBe("take-hit");
});

it("misses somebody who has moved out of reach", () => {
  const fight = createCloseFight();
  const { left, right } = fight;
  const before = right.stamina;
  landStrikes(fight, [{ attacker: left, kind: "kick", targetId: right.id }]);
  expect(fight.events[0].kind).toBe("attack-missed");
  expect(right.stamina).toBe(before);
});

it("leaves an exhausted attacker with less behind the punch", () => {
  const [fresh, tired] = [10, 0].map((energy) => {
    const fight = createCloseFight();
    fight.left.energy = energy;
    const before = fight.middle.stamina;
    landStrikes(fight, [{ attacker: fight.left, kind: "punch", targetId: fight.middle.id }]);
    return before - fight.middle.stamina;
  });
  expect(tired).toBeCloseTo(fresh / 2);
});

describe("blocking and dodging", () => {
  function readShares(
    mine: Partial<FighterStats>,
    theirs: Partial<FighterStats> = {},
    action: "guard" | "watch" = "guard",
  ): Record<"dodge" | "block" | "hit", number> {
    const [target, attacker] = placeFighters(
      [createEntrant("Target", mine), createEntrant("Attacker", theirs)],
      createSeededChance(1),
    );
    target.position = { x: 380, y: 170 };
    target.facing = "right";
    attacker.position = { x: 420, y: 170 };
    startAction(target, action, 0, 0);
    const { dodge, block, hit } = weighAnswers(attacker, target, "punch", 0);
    const total = dodge + block + hit;
    return { dodge: dodge / total, block: block / total, hit: hit / total };
  }

  it("guarding stops most attacks from an equal", () => {
    expect(readShares({}).hit).toBeLessThan(0.2);
    expect(readShares({}, {}, "watch").hit).toBeGreaterThan(readShares({}).hit * 2.5);
  });

  it("being fitter helps to dodge, and being stronger to block", () => {
    const equal = readShares({});
    expect(readShares({ fitness: 6 }).dodge).toBeGreaterThan(equal.dodge * 1.3);
    expect(readShares({ strength: 6 }).block).toBeGreaterThan(equal.block * 1.1);
    expect(readShares({}, { fitness: 6 }).dodge).toBeLessThan(equal.dodge);
    expect(readShares({}, { strength: 6 }).block).toBeLessThan(equal.block);
  });

  it("strength and fitness matter far more to it than intelligence", () => {
    const gainFromIntelligence = readShares({}).hit - readShares({ intelligence: 8 }).hit;
    const gainFromBody = readShares({}).hit - readShares({ strength: 6, fitness: 6 }).hit;
    expect(gainFromBody).toBeGreaterThan(gainFromIntelligence * 2);
  });
});

it("guards against a punch mostly by blocking it, and against a kick mostly by dodging it", () => {
  const { left, middle } = createCloseFight();
  middle.facing = "left";
  startAction(middle, "guard", 0, 0);
  const punch = weighAnswers(left, middle, "punch", 0);
  const kick = weighAnswers(left, middle, "kick", 0);
  expect(punch.block).toBeGreaterThan(punch.dodge);
  expect(kick.dodge).toBeGreaterThan(kick.block);
});

it("leaves somebody resting about half as able to answer as somebody standing there", () => {
  const [resting, standing] = (["rest", "watch"] as const).map((action) => {
    const { left, middle } = createCloseFight();
    middle.facing = "left";
    startAction(middle, action, 0, 0);
    return weighAnswers(left, middle, "punch", 0).block;
  });
  expect(resting).toBeGreaterThan(standing * 0.4);
  expect(resting).toBeLessThan(standing * 0.7);
});

describe("being stunned", () => {
  // Every chance of anything comes off.
  function landLuckyAttack(kind: "punch" | "kick") {
    const fight = createCloseFight();
    fight.chance = { ...fight.chance, pickFraction: () => 0.999, happens: () => true };
    const { left, middle } = fight;
    landStrikes(fight, [{ attacker: left, kind, targetId: middle.id }]);
    return { left, middle };
  }

  it("comes between taking a punch and getting over it", () => {
    const { middle } = landLuckyAttack("punch");
    expect(middle.activity.stages.map(({ pose }) => pose)).toEqual([
      "taking-hit",
      "stunned",
      "taking-hit",
    ]);
    expect(middle.activity.stages[1].milliseconds).toBeLessThan(stunRules.milliseconds * 1.2);
  });

  it("never comes from a kick", () => {
    const { middle } = landLuckyAttack("kick");
    expect(middle.activity.stages.map(({ pose }) => pose)).not.toContain("stunned");
  });

  it("leaves no way to block or dodge", () => {
    const { left, middle } = landLuckyAttack("punch");
    middle.facing = "left";
    middle.activity.stages.shift();
    expect(weighAnswers(left, middle, "kick", 0)).toMatchObject({ block: 0, dodge: 0 });
  });
});

describe("a skillful move", () => {
  // Every chance of anything comes off, and the pick among answers is the one given.
  function land(targetSkill: number, answerPick: number, isSkillful = false) {
    const fight = createCloseFight();
    fight.chance = { ...fight.chance, pickFraction: () => answerPick, happens: () => true };
    const { left, middle } = fight;
    middle.facing = "left";
    middle.stats = { ...middle.stats, skill: targetSkill };
    startAction(middle, "guard", 0, 0);
    const before = middle.stamina;
    landStrikes(fight, [{ attacker: left, kind: "kick", targetId: middle.id, isSkillful }]);
    return { left, middle, damage: before - middle.stamina };
  }

  it("does more damage when it is an attack", () => {
    expect(land(0, 0.999, true).damage).toBeCloseTo(
      land(0, 0.999).damage * skillfulMoves.damageFactor,
    );
  });

  it.each([
    ["dodge", 0],
    ["block", 0.7],
  ])("staggers the attacker when it is a %s", (name, answerPick) => {
    const { left, middle } = land(5, answerPick);
    expect(middle.activity).toMatchObject({ name, stages: [{ isSkillful: true }, {}] });
    expect(left.activity.stages[0].pose).toBe("stunned");
  });

  it("never comes from somebody without skill, or who is taking a dive", () => {
    expect(land(0, 0).left.activity.stages[0].pose).toBe("standing");
    const { middle } = createCloseFight();
    middle.stats = { ...middle.stats, skill: 10 };
    middle.condition = { ...middle.condition, isTakingADive: true };
    const certain = { ...createSeededChance(1), happens: () => true };
    expect(happensSkillfully(middle, 0, certain)).toBe(false);
  });
});

describe("a barrage of punches", () => {
  // Whether a second punch would arrive before the first had been got over.
  function canPunchAgainInTime(
    attackerStats: Partial<FighterStats>,
    isRampaging: boolean,
  ): boolean {
    const fight = createCloseFight();
    fight.chance = { ...fight.chance, pickFraction: () => 0.999, happens: () => false };
    const { left: attacker, middle: target } = fight;
    attacker.stats = { ...attacker.stats, ...attackerStats };
    attacker.rampageEndsAt = isRampaging ? 1_000_000 : 0;
    landStrikes(fight, [{ attacker, kind: "punch", targetId: target.id }]);
    const cooldown = sumStages(attacker);
    startAction(attacker, "punch", 0, fight.now);
    return cooldown + sumStages(attacker) < sumStages(target);
  }

  function sumStages({ activity }: FightingFighter): number {
    return activity.stages.reduce((total, { milliseconds }) => total + milliseconds, 0);
  }

  it("comes from a very fast, aggressive fighter on a rampage", () => {
    expect(canPunchAgainInTime({ fitness: 10, aggression: 10 }, true)).toBe(true);
  });

  it("does not happen between equals", () => {
    expect(canPunchAgainInTime({}, false)).toBe(false);
  });
});

describe("injuries from kicks", () => {
  // The middle fighter has their back to the one on the left, so the attack cannot be answered.
  // The injury is decided by how likely it is: anything likelier than the threshold happens.
  function landOnMiddle(kind: "punch" | "kick", threshold: number, isInjured = false) {
    const fight = createCloseFight();
    const { left, middle, chance } = fight;
    fight.chance = { ...chance, happens: (probability) => probability > threshold };
    const conditionBefore = { ...middle.condition, isInjured };
    middle.condition = conditionBefore;
    landStrikes(fight, [{ attacker: left, kind, targetId: middle.id }]);
    const injuries = fight.events.filter((event) => event.kind === "injured");
    return { fight, left, middle, injuries, conditionBefore };
  }

  it("injures whoever the kick lands on, at once", () => {
    const { left, middle, injuries, conditionBefore } = landOnMiddle("kick", 0.05);
    expect(middle.condition.isInjured).toBe(true);
    expect(middle.stamina).toBeLessThanOrEqual(calculateStaminaCeiling(middle));
    expect(injuries).toMatchObject([{ fighterId: middle.id, otherFighterId: left.id }]);
    // The set-up of the fight, which shares this, is left alone.
    expect(conditionBefore.isInjured).toBe(false);
  });

  it("never injures with a punch", () => {
    expect(landOnMiddle("punch", 0.05).injuries).toEqual([]);
  });

  it("is likelier to hurt somebody who is injured already", () => {
    expect(landOnMiddle("kick", 0.1).injuries).toEqual([]);
    expect(landOnMiddle("kick", 0.1, true).injuries).toHaveLength(1);
  });

  it("injures somebody only once in a fight", () => {
    const { fight, left, middle } = landOnMiddle("kick", 0.05);
    landStrikes(fight, [{ attacker: left, kind: "kick", targetId: middle.id }]);
    expect(fight.events.filter((event) => event.kind === "injured")).toHaveLength(1);
  });
});
