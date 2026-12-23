import { describe, expect, it } from "vitest";
import { measureAgainstOrdinary } from "./measure-against-ordinary-for-tests";

// Behaviour differs so much that few fights are enough to show it.
const fightCountForBehaviour = 60;

describe("stats show in how a fighter behaves", () => {
  it("clever fighters look behind them far more often", () => {
    const stupid = measureAgainstOrdinary({ intelligence: 1 }, {}, 3, fightCountForBehaviour);
    const clever = measureAgainstOrdinary({ intelligence: 10 }, {}, 3, fightCountForBehaviour);
    expect(clever.looksBehindPerFight).toBeGreaterThan(stupid.looksBehindPerFight * 1.5);
  });

  it("aggressive fighters attack more, look behind less, and go on more rampages", () => {
    const aggressive = measureAgainstOrdinary({ aggression: 9 }, {}, 3, fightCountForBehaviour);
    const calm = measureAgainstOrdinary({ aggression: 1 }, {}, 3, fightCountForBehaviour);
    expect(aggressive.shareOfTimeByIntention.engage).toBeGreaterThan(
      calm.shareOfTimeByIntention.engage + 0.2,
    );
    expect(calm.looksBehindPerFight).toBeGreaterThan(aggressive.looksBehindPerFight * 1.5);
    expect(aggressive.rampagesPerFight).toBeGreaterThan(calm.rampagesPerFight * 2);
  });

  it("aggressive fighters hit harder, and leave less time for guarding and retreating", () => {
    const aggressive = measureAgainstOrdinary({ aggression: 9 }, {}, 3, fightCountForBehaviour);
    const ordinary = measureAgainstOrdinary({}, {}, 3, fightCountForBehaviour);
    expect(aggressive.damagePerLandedAttack).toBeGreaterThan(ordinary.damagePerLandedAttack * 1.15);
    const [cautiousTime, ordinaryCautiousTime] = [aggressive, ordinary].map(
      ({ shareOfTimeByIntention: { defend, escape } }) => defend + escape,
    );
    expect(cautiousTime).toBeLessThan(ordinaryCautiousTime);
  });

  it("passive fighters would rather watch than attack", () => {
    const { shareOfTimeByIntention: passive } = measureAgainstOrdinary(
      { aggression: 0 },
      {},
      3,
      fightCountForBehaviour,
    );
    const { shareOfTimeByIntention: ordinary } = measureAgainstOrdinary(
      {},
      {},
      3,
      fightCountForBehaviour,
    );
    expect(passive.observe).toBeGreaterThan(ordinary.observe * 2);
    expect(passive.observe).toBeGreaterThan(passive.engage);
  });

  it("strong fighters hit harder", () => {
    const strong = measureAgainstOrdinary({ strength: 9 }, {}, 1, fightCountForBehaviour);
    const weak = measureAgainstOrdinary({ strength: 1 }, {}, 1, fightCountForBehaviour);
    expect(strong.damagePerLandedAttack).toBeGreaterThan(weak.damagePerLandedAttack * 2);
  });

  it("clever fighters avoid the trouble that stupid ones walk into", () => {
    const stupid = measureAgainstOrdinary({ intelligence: 1 }, {}, 2, fightCountForBehaviour);
    const clever = measureAgainstOrdinary({ intelligence: 10 }, {}, 2, fightCountForBehaviour);
    expect(clever.counterattacksPerFight).toBeGreaterThan(stupid.counterattacksPerFight * 2);
    expect(stupid.hitsWhileRestingPerFight).toBeGreaterThan(clever.hitsWhileRestingPerFight * 4);
    expect(stupid.hitsFromBehindPerFight).toBeGreaterThan(clever.hitsFromBehindPerFight * 1.5);
    expect(stupid.shareOfTimeFlanked).toBeGreaterThan(clever.shareOfTimeFlanked * 1.5);
    expect(clever.shareOfTimeByIntention.observe).toBeGreaterThan(
      stupid.shareOfTimeByIntention.observe,
    );
  });
});
