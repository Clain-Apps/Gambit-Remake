import { countNoTimeYet, type FightEntrant, type FightSetup, type Intention } from "./fight-state";
import { simulateFight } from "./simulate-fight";

// Runs many fights between the same fighters, to see whether stats matter as much as they should.
export type FighterMeasurement = {
  fighterId: string;
  name: string;
  wins: number;
  attacksPerFight: number;
  // Shares from 0 to 1.
  shareOfAttacksLanded: number;
  damagePerLandedAttack: number;
  looksBehindPerFight: number;
  rampagesPerFight: number;
  counterattacksPerFight: number;
  skillfulMovesPerFight: number;
  attacksFromBehindPerFight: number;
  hitsFromBehindPerFight: number;
  hitsWhileRestingPerFight: number;
  shareOfTimeFlanked: number;
  shareOfTimeByIntention: Record<Intention, number>;
};

export type FightMeasurements = {
  fightCount: number;
  draws: number;
  // Draws because time ran out, rather than a double knockout.
  outOfTime: number;
  // How long the fights took to decide: the middle one, and the edges of the middle 80%.
  seconds: { median: number; short: number; long: number };
  fighters: FighterMeasurement[];
};

export type FightMeasurer = {
  // Runs some more fights and adds them to the totals.
  run(fightCount: number): void;
  read(): FightMeasurements;
};

type FighterTotals = {
  wins: number;
  attacks: number;
  landed: number;
  damage: number;
  looksBehind: number;
  rampages: number;
  counterattacks: number;
  skillfulMoves: number;
  attacksFromBehind: number;
  hitsFromBehind: number;
  hitsWhileResting: number;
  millisecondsFlanked: number;
  millisecondsByIntention: Record<Intention, number>;
};

// Works in batches, so that a browser can stay responsive between them. Every fight has its own
// seed, counting up from the first.
export function createFightMeasurer({ entrants, maximumSeconds, seed }: FightSetup): FightMeasurer {
  const totals = entrants.map(createEmptyTotals);
  const durations: number[] = [];
  let draws = 0;
  let outOfTime = 0;

  function run(fightCount: number): void {
    for (let fight = 0; fight < fightCount; fight += 1) {
      const result = simulateFight({ entrants, maximumSeconds, seed: seed + durations.length });
      durations.push(result.decidedAt / 1000);
      if (result.winnerId === null) draws += 1;
      if (result.isOutOfTime) outOfTime += 1;
      result.tallies.forEach(({ fighterId, tally }, index) => {
        const total = totals[index];
        if (fighterId === result.winnerId) total.wins += 1;
        total.attacks += tally.punchesThrown + tally.kicksThrown;
        total.landed += tally.attacksLanded;
        total.damage += tally.damageDealt;
        total.looksBehind += tally.looksBehind;
        total.rampages += tally.rampages;
        total.counterattacks += tally.counterattacks;
        total.skillfulMoves += tally.skillfulMoves;
        total.attacksFromBehind += tally.attacksFromBehind;
        total.hitsFromBehind += tally.hitsFromBehind;
        total.hitsWhileResting += tally.hitsWhileResting;
        total.millisecondsFlanked += tally.millisecondsFlanked;
        for (const intention of listIntentions(total.millisecondsByIntention)) {
          total.millisecondsByIntention[intention] += tally.millisecondsByIntention[intention];
        }
      });
    }
  }

  function read(): FightMeasurements {
    const fightCount = durations.length;
    const sortedDurations = durations.toSorted((one, other) => one - other);
    function readDurationAt(share: number): number {
      return sortedDurations[Math.floor((fightCount - 1) * share)] ?? 0;
    }

    return {
      fightCount,
      draws,
      outOfTime,
      seconds: {
        median: readDurationAt(0.5),
        short: readDurationAt(0.1),
        long: readDurationAt(0.9),
      },
      fighters: entrants.map((entrant, index) =>
        summariseFighter(entrant, totals[index], fightCount),
      ),
    };
  }

  return { run, read };
}

export function measureFights(setup: FightSetup, fightCount: number): FightMeasurements {
  const measurer = createFightMeasurer(setup);
  measurer.run(fightCount);
  return measurer.read();
}

function createEmptyTotals(): FighterTotals {
  return {
    wins: 0,
    attacks: 0,
    landed: 0,
    damage: 0,
    looksBehind: 0,
    rampages: 0,
    counterattacks: 0,
    skillfulMoves: 0,
    attacksFromBehind: 0,
    hitsFromBehind: 0,
    hitsWhileResting: 0,
    millisecondsFlanked: 0,
    millisecondsByIntention: countNoTimeYet(),
  };
}

function summariseFighter(
  { id, name }: FightEntrant,
  totals: FighterTotals,
  fightCount: number,
): FighterMeasurement {
  const perFight = 1 / Math.max(1, fightCount);
  const shareOfTimeByIntention = { ...totals.millisecondsByIntention };
  const totalTime = Object.values(shareOfTimeByIntention).reduce((sum, time) => sum + time, 0);
  for (const intention of listIntentions(shareOfTimeByIntention)) {
    shareOfTimeByIntention[intention] /= Math.max(1, totalTime);
  }
  return {
    fighterId: id,
    name,
    wins: totals.wins,
    attacksPerFight: totals.attacks * perFight,
    shareOfAttacksLanded: totals.landed / Math.max(1, totals.attacks),
    damagePerLandedAttack: totals.damage / Math.max(1, totals.landed),
    looksBehindPerFight: totals.looksBehind * perFight,
    rampagesPerFight: totals.rampages * perFight,
    counterattacksPerFight: totals.counterattacks * perFight,
    skillfulMovesPerFight: totals.skillfulMoves * perFight,
    attacksFromBehindPerFight: totals.attacksFromBehind * perFight,
    hitsFromBehindPerFight: totals.hitsFromBehind * perFight,
    hitsWhileRestingPerFight: totals.hitsWhileResting * perFight,
    shareOfTimeFlanked: totals.millisecondsFlanked / Math.max(1, totalTime),
    shareOfTimeByIntention,
  };
}

function listIntentions(times: Record<Intention, number>): Intention[] {
  return Object.keys(times) as Intention[];
}
