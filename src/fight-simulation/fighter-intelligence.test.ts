import { describe, expect, it } from "vitest";
import { movePoint, type Point } from "./arena";
import { chooseAction, type ActionName } from "./choose-action";
import { chooseHeadingToBetterPosition, measureStandingBetween } from "./choose-direction";
import { chooseIntention } from "./choose-intention";
import { decideWhatToDo } from "./decide-what-to-do";
import { placeFighters } from "./enter-arena";
import type { FightingFighter, FightState, Intention } from "./fight-state";
import { lookAround } from "./fighter-awareness";
import { createEntrant } from "./fighters-for-tests";
import { startAction, startStages } from "./perform-action";
import { readSituation } from "./read-situation";
import { createSeededChance } from "./seeded-chance";

// The same moment, seen by a clever fighter and by a stupid one. Players bet on this difference, so
// each clever habit has its own test.
const cleverIntelligence = 10;
const stupidIntelligence = 1;
const now = 3000;

type Moment = {
  thinker: FightingFighter;
  opponent: FightingFighter;
  third: FightingFighter;
  state: FightState;
};

// Two fighters face to face within reach, each with the other on their mind, and perhaps a third.
function createMoment(
  intelligence: number,
  arrange: (moment: Moment) => void,
  thirdPosition?: Point,
): Moment {
  const chance = createSeededChance(1);
  const entrants = [
    createEntrant("Thinker", { intelligence }),
    createEntrant("Opponent"),
    createEntrant("Third"),
  ].slice(0, thirdPosition ? 3 : 2);
  const fighters = placeFighters(entrants, chance);
  const [thinker, opponent, third] = fighters;
  const state = { now, chance, events: [], fighters };
  thinker.position = { x: 380, y: 170 };
  thinker.facing = "right";
  opponent.position = { x: 470, y: 170 };
  opponent.facing = "left";
  thinker.plan = { ...thinker.plan, opponentId: opponent.id };
  opponent.plan = { ...opponent.plan, opponentId: thinker.id };
  for (const fighter of fighters) fighter.lastCombatAt = now;
  if (thirdPosition) third.position = thirdPosition;
  const moment = { thinker, opponent, third, state };
  arrange(moment);
  lookAround(state);
  return moment;
}

function readChancesOfWanting({ thinker, state }: Moment): Record<Intention, number> {
  const situation = readSituation(thinker, state.fighters.length - 1, now);
  const { choice } = chooseIntention(thinker, situation, now, state.chance);
  return Object.fromEntries(
    choice.options.map(({ name, probability }) => [name, probability]),
  ) as Record<Intention, number>;
}

function readChanceOfDoing(
  { thinker, state }: Moment,
  intention: Intention,
  action: ActionName,
): number {
  const situation = readSituation(thinker, state.fighters.length - 1, now);
  const { options } = chooseAction(thinker, situation, intention, state.chance);
  return options.find(({ name }) => name === action)?.probability ?? 0;
}

function compareWants(
  arrange: (moment: Moment) => void,
  thirdPosition?: Point,
): Record<"clever" | "stupid", Record<Intention, number>> {
  return {
    clever: readChancesOfWanting(createMoment(cleverIntelligence, arrange, thirdPosition)),
    stupid: readChancesOfWanting(createMoment(stupidIntelligence, arrange, thirdPosition)),
  };
}

function letTheOthersFight({ opponent, third }: Moment): void {
  opponent.position = { x: 590, y: 170 };
  opponent.facing = "right";
  opponent.plan.opponentId = third.id;
  third.facing = "left";
  third.plan.opponentId = opponent.id;
}

function leaveOpen(fighter: FightingFighter): void {
  startStages(fighter, "attack", now, [{ pose: "punching", milliseconds: 900, isExposed: true }]);
}

describe("saving energy for the right moment", () => {
  function compareEnergy(mine: number, theirs: number): Record<Intention, number> {
    return readChancesOfWanting(
      createMoment(cleverIntelligence, ({ thinker, opponent }) => {
        thinker.stamina *= 0.4;
        thinker.energy = mine;
        opponent.energy = theirs;
      }),
    );
  }

  it("clever fighters guard while the opponent has more energy", () => {
    const { defend, escape } = compareEnergy(3, 10);
    expect(defend).toBeGreaterThan(0.7);
    expect(escape).toBeLessThan(0.15);
  });

  it("and get away to rest once the opponent has worn themselves out", () => {
    expect(compareEnergy(10, 1).escape).toBeGreaterThan(compareEnergy(3, 10).escape * 3);
  });
});

describe("countering", () => {
  it("clever fighters guard against somebody who is ready, and stupid ones just attack", () => {
    const { clever, stupid } = compareWants(() => {});
    expect(clever.defend).toBeGreaterThan(clever.engage * 2);
    expect(stupid.engage).toBeGreaterThan(stupid.defend * 2);
  });

  it("clever fighters strike back while the opponent recovers from an attack", () => {
    const { clever } = compareWants(({ opponent }) =>
      startStages(opponent, "attack", now, [
        { pose: "punching", milliseconds: 900, isExposed: true },
      ]),
    );
    expect(clever.engage).toBeGreaterThan(0.75);
  });

  it("but not once it is too late to get there in time", () => {
    const { clever } = compareWants(({ opponent }) =>
      startStages(opponent, "attack", now, [
        { pose: "punching", milliseconds: 100, isExposed: true },
      ]),
    );
    expect(clever.defend).toBeGreaterThan(clever.engage);
  });

  it("a block invites a counterattack, and a dodge a retreat", () => {
    const [blocked, dodged] = (["block", "dodge"] as const).map((lastAvoidedAttackBy) =>
      readChancesOfWanting(
        createMoment(5, ({ thinker, opponent }) => {
          Object.assign(thinker, { lastAvoidedAttackAt: now, lastAvoidedAttackBy });
          leaveOpen(opponent);
        }),
      ),
    );
    expect(blocked.engage).toBeGreaterThan(dodged.engage);
    expect(dodged.escape).toBeGreaterThan(blocked.escape);
  });

  it("clever fighters use the opening to get away from somebody much better", () => {
    const { clever, stupid } = compareWants(({ thinker, opponent }) => {
      Object.assign(thinker, { lastAvoidedAttackAt: now, lastAvoidedAttackBy: "dodge" });
      thinker.stamina *= 0.5;
      opponent.stats = { ...opponent.stats, strength: 7, fitness: 7 };
      opponent.stamina *= 2;
      leaveOpen(opponent);
    });
    expect(clever.escape).toBeGreaterThan(clever.engage);
    expect(clever.escape).toBeGreaterThan(stupid.escape);
  });

  it("clever fighters only kick when there is time for one", () => {
    function readChanceOfKicking(millisecondsLeft: number): number {
      const moment = createMoment(cleverIntelligence, ({ opponent }) =>
        startStages(opponent, "attack", now, [
          { pose: "punching", milliseconds: millisecondsLeft, isExposed: true },
        ]),
      );
      return readChanceOfDoing(moment, "engage", "kick");
    }
    expect(readChanceOfKicking(1000)).toBeGreaterThan(readChanceOfKicking(400) * 2);
  });
});

describe("knowing themselves and their opponent", () => {
  it("clever fighters back off or guard when worn out, instead of attacking", () => {
    const { clever, stupid } = compareWants(({ thinker }) => {
      thinker.energy = 1;
      thinker.spirit = 1;
    });
    expect(clever.engage).toBeLessThan(0.05);
    expect(clever.defend + clever.escape).toBeGreaterThan(0.75);
    expect(stupid.engage).toBeGreaterThan(clever.engage * 4);
  });

  it("clever fighters stay off somebody on a rampage", () => {
    const { clever, stupid } = compareWants(({ opponent }) => {
      opponent.rampageEndsAt = now + 4000;
    });
    expect(clever.engage).toBeLessThan(0.05);
    expect(stupid.engage).toBeGreaterThan(0.4);
  });

  it("clever fighters pick the worn-out opponent, and stupid ones the nearest", () => {
    function readChosenOpponent(intelligence: number): string | undefined {
      const { thinker, state } = createMoment(
        intelligence,
        ({ thinker, opponent, third }) => {
          thinker.plan.opponentId = null;
          opponent.position = { x: 550, y: 170 };
          opponent.plan.opponentId = third.id;
          third.plan.opponentId = opponent.id;
          third.energy = 1;
          third.spirit = 0;
          third.stamina *= 0.3;
        },
        { x: 610, y: 170 },
      );
      const { opponent } = readSituation(thinker, 2, now);
      return state.fighters.find(({ id }) => id === opponent?.id)?.name;
    }
    expect(readChosenOpponent(cleverIntelligence)).toBe("Third");
    expect(readChosenOpponent(stupidIntelligence)).toBe("Opponent");
  });

  it("stupid fighters kneel down in front of an opponent, and clever ones do not", () => {
    const { clever, stupid } = compareWants(({ thinker }) => {
      thinker.energy = 1;
      thinker.stamina *= 0.5;
    });
    expect(clever.recover).toBeLessThan(0.03);
    expect(stupid.recover).toBeGreaterThan(0.2);
  });
});

describe("getting away", () => {
  it("clever fighters keep facing an opponent who could hit their back", () => {
    const clever = createMoment(cleverIntelligence, () => {});
    const stupid = createMoment(stupidIntelligence, () => {});
    expect(readChanceOfDoing(clever, "escape", "flee")).toBeLessThan(0.1);
    expect(readChanceOfDoing(stupid, "escape", "flee")).toBeGreaterThan(0.8);
  });

  it("clever fighters turn and run once the opponent is busy recovering", () => {
    const clever = createMoment(cleverIntelligence, ({ opponent }) =>
      startStages(opponent, "take-hit", now, [{ pose: "taking-hit", milliseconds: 900 }]),
    );
    expect(readChanceOfDoing(clever, "escape", "flee")).toBeGreaterThan(0.8);
  });

  it("clever fighters slip away when somebody else goes for their opponent", () => {
    const arrival = { x: 570, y: 170 };
    const joined = compareWants(({ opponent, third }) => {
      third.plan.opponentId = opponent.id;
      third.facing = "left";
    }, arrival);
    const alone = compareWants(({ third }) => {
      third.facing = "right";
    }, arrival);
    expect(joined.clever.escape).toBeGreaterThan(alone.clever.escape * 2);
    expect(joined.clever.escape).toBeGreaterThan(joined.stupid.escape * 2);
  });
});

describe("resting", () => {
  // The opponent is far away, behind the thinker, who has just looked.
  function restWithBackTurned({ thinker, opponent, state }: Moment): void {
    opponent.position = { x: 750, y: 170 };
    thinker.position = { x: 100, y: 170 };
    thinker.energy = 1;
    lookAround(state);
    thinker.facing = "left";
  }

  it("clever fighters turn to face the opponent first, and stupid ones just kneel down", () => {
    const clever = createMoment(cleverIntelligence, restWithBackTurned);
    const stupid = createMoment(stupidIntelligence, restWithBackTurned);
    expect(readChanceOfDoing(clever, "recover", "rest")).toBeLessThan(0.05);
    expect(readChanceOfDoing(clever, "recover", "turn-round")).toBeGreaterThan(0.8);
    expect(readChanceOfDoing(stupid, "recover", "rest")).toBeGreaterThan(0.6);
  });

  describe("worn out in between two others, after checking both sides", () => {
    function readMoment(intelligence: number, isSomebodyComing: boolean): Moment {
      return createMoment(
        intelligence,
        ({ thinker, opponent, third, state }) => {
          thinker.energy = 1;
          opponent.position = { x: 530, y: 170 };
          third.plan.opponentId = opponent.id;
          opponent.plan.opponentId = isSomebodyComing ? thinker.id : third.id;
          thinker.facing = "left";
          lookAround(state);
          thinker.facing = "right";
          thinker.lastLookedBehindAt = now;
        },
        { x: 230, y: 170 },
      );
    }

    it("clever fighters rest right there while nobody is after them", () => {
      const moment = readMoment(cleverIntelligence, false);
      expect(readChancesOfWanting(moment).recover).toBeGreaterThan(0.6);
      expect(readChanceOfDoing(moment, "recover", "rest")).toBeGreaterThan(0.6);
    });

    it("but not once one of them is", () => {
      const { recover } = readChancesOfWanting(readMoment(cleverIntelligence, true));
      expect(recover).toBeLessThan(0.2);
    });
  });

  describe("somebody close by has their back turned", () => {
    function readWants(shape: Partial<Record<"stamina" | "energy" | "spirit", number>>) {
      const moment = createMoment(
        cleverIntelligence,
        (moment) => {
          letTheOthersFight(moment);
          moment.opponent.position = { x: 520, y: 170 };
          const { thinker } = moment;
          thinker.stamina *= shape.stamina ?? 1;
          thinker.energy *= shape.energy ?? 1;
          thinker.spirit *= shape.spirit ?? 1;
        },
        { x: 560, y: 170 },
      );
      return readChancesOfWanting(moment);
    }

    it("clever fighters in good shape take the cheap shot", () => {
      expect(readWants({}).engage).toBeGreaterThan(0.85);
    });

    it("but in bad shape they would rather recover", () => {
      const { recover, engage } = readWants({ stamina: 0.3, energy: 0.2, spirit: 0.3 });
      expect(recover).toBeGreaterThan(engage);
    });

    it.each(["stamina", "energy", "spirit"] as const)("low %s makes them hold back", (part) => {
      expect(readWants({ [part]: 0.2 }).engage).toBeLessThan(readWants({}).engage);
      expect(readWants({ [part]: 0.2 }).recover).toBeGreaterThan(readWants({}).recover);
    });
  });

  it("clever fighters keep resting until nearly recovered while nobody is after them", () => {
    const { clever } = compareWants(
      (moment) => {
        letTheOthersFight(moment);
        moment.thinker.stamina *= 0.75;
        moment.thinker.plan.intention = "recover";
      },
      { x: 710, y: 170 },
    );
    expect(clever.recover).toBeGreaterThan(clever.engage);
  });

  it("clever fighters get up when they see somebody coming, and stupid ones stay down", () => {
    const isStillResting = [cleverIntelligence, stupidIntelligence].map((intelligence) => {
      const { thinker, state } = createMoment(intelligence, ({ thinker }) =>
        startAction(thinker, "rest", 0, now),
      );
      decideWhatToDo(state, false);
      return thinker.activity.name === "recover";
    });
    expect(isStillResting).toEqual([false, true]);
  });
});

describe("several opponents", () => {
  it("clever fighters go for a turned back close by, instead of standing and watching", () => {
    const { clever } = compareWants(
      (moment) => {
        letTheOthersFight(moment);
        moment.opponent.position = { x: 520, y: 170 };
      },
      { x: 560, y: 170 },
    );
    expect(clever.engage).toBeGreaterThan(0.8);
  });

  it("clever fighters stand back while the others wear each other out", () => {
    // Nobody has their back turned to the thinker: the opponent looks this way, past them.
    const { clever, stupid } = compareWants(
      (moment) => {
        letTheOthersFight(moment);
        moment.opponent.facing = "left";
      },
      { x: 630, y: 170 },
    );
    expect(clever.observe).toBeGreaterThan(0.5);
    expect(stupid.engage).toBeGreaterThan(clever.engage * 2);
  });

  it("clever fighters do not wait just because the others are some way off", () => {
    const { clever } = compareWants(
      (moment) => {
        letTheOthersFight(moment);
        moment.opponent.position = { x: 650, y: 170 };
      },
      { x: 690, y: 170 },
    );
    expect(clever.engage).toBeGreaterThan(0.6);
  });

  describe("one of them is much stronger", () => {
    function meetSomebodyStrong({ opponent }: Moment): void {
      opponent.stats = { ...opponent.stats, strength: 8, fitness: 8 };
      opponent.stamina *= 2;
    }

    it("clever fighters join in while somebody else keeps them busy, even from the front", () => {
      const { clever } = compareWants(
        (moment) => {
          letTheOthersFight(moment);
          meetSomebodyStrong(moment);
          moment.opponent.facing = "left";
          moment.third.position = { x: 550, y: 170 };
        },
        { x: 550, y: 170 },
      );
      expect(clever.engage).toBeGreaterThan(0.7);
    });

    it("clever fighters leave the helper alone, and go for the strong one", () => {
      const { thinker, opponent } = createMoment(
        cleverIntelligence,
        (moment) => {
          letTheOthersFight(moment);
          meetSomebodyStrong(moment);
          // The helper is nearer, with their back turned.
          moment.third.position = { x: 530, y: 170 };
          moment.third.facing = "right";
          moment.opponent.position = { x: 580, y: 170 };
        },
        { x: 530, y: 170 },
      );
      expect(readSituation(thinker, 2, now).opponent?.id).toBe(opponent.id);
    });

    it("clever fighters will not face them alone", () => {
      const { clever, stupid } = compareWants(meetSomebodyStrong, { x: 690, y: 170 });
      expect(clever.engage).toBeLessThan(0.05);
      expect(stupid.engage).toBeGreaterThan(0.3);
    });
  });

  it("clever fighters move out from between two opponents", () => {
    const { clever, stupid } = compareWants(
      ({ thinker, opponent, third }) => {
        opponent.position = { x: 610, y: 170 };
        third.facing = "right";
        thinker.memory.clear();
        thinker.facing = "left";
        lookAround({ now, chance: createSeededChance(1), events: [], fighters: [thinker, third] });
        thinker.facing = "right";
      },
      { x: 200, y: 170 },
    );
    expect(clever.reposition).toBeGreaterThan(0.25);
    expect(clever.reposition).toBeGreaterThan(stupid.reposition * 3);
  });

  it("the better position has everybody on one side", () => {
    const { thinker } = createMoment(cleverIntelligence, () => {});
    const opponents = [
      { x: 260, y: 200 },
      { x: 500, y: 200 },
    ];
    const before = measureStandingBetween(thinker.position, opponents);
    for (let step = 0; step < 60; step += 1) {
      const heading = chooseHeadingToBetterPosition(thinker, opponents);
      startAction(thinker, "find-better-position", heading, now);
      thinker.position = movePoint(thinker.position, heading, 10);
    }
    expect(before).toBeGreaterThan(0.5);
    expect(measureStandingBetween(thinker.position, opponents)).toBeLessThan(0.1);
  });
});

describe("finishing an opponent off", () => {
  function readChanceOfKicking(intelligence: number, arrange: (moment: Moment) => void): number {
    return readChanceOfDoing(createMoment(intelligence, arrange), "engage", "kick");
  }

  function wearOut({ opponent }: Moment): void {
    opponent.energy = 1;
    opponent.spirit = 1;
    opponent.stamina *= 0.3;
  }

  function stun({ opponent }: Moment): void {
    startStages(opponent, "take-hit", now, [{ pose: "stunned", milliseconds: 500 }]);
  }

  it("clever fighters kick somebody who has to get away and rest", () => {
    const usual = readChanceOfKicking(cleverIntelligence, () => {});
    expect(readChanceOfKicking(cleverIntelligence, wearOut)).toBeGreaterThan(usual * 1.5);
  });

  it("clever fighters kick somebody who is stunned", () => {
    expect(readChanceOfKicking(cleverIntelligence, stun)).toBeGreaterThan(0.6);
  });
});
