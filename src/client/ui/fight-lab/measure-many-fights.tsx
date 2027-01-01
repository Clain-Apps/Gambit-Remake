import { useEffect, useState } from "react";
import type { FightSetup, Intention } from "@/fight-simulation/fight-state";
import { createFightMeasurer, type FightMeasurements } from "@/fight-simulation/measure-fights";
import { asPercentage } from "./as-percentage";
import styles from "./fight-lab.module.scss";

const fightCount = 1000;
const fightsPerBatch = 10;
const intentions: Intention[] = ["engage", "defend", "observe", "reposition", "escape", "recover"];

// Runs the same match-up many times. The fights run in small batches, so the page stays usable.
export function MeasureManyFights({ setup }: { setup: FightSetup }) {
  const [measurements, setMeasurements] = useState<FightMeasurements>();

  useEffect(() => {
    const measurer = createFightMeasurer(setup);
    function runNextBatch(): void {
      measurer.run(fightsPerBatch);
      const latest = measurer.read();
      setMeasurements(latest);
      if (latest.fightCount < fightCount) timer = setTimeout(runNextBatch);
    }

    let timer = setTimeout(runNextBatch);
    return () => clearTimeout(timer);
  }, [setup]);

  if (measurements === undefined) return <p role="status">Starting…</p>;
  const { fighters, draws, outOfTime, seconds } = measurements;
  const share = (count: number) => asPercentage(count / measurements.fightCount);
  return (
    <div className={styles.measurements}>
      <p>
        <strong>
          {measurements.fightCount} of {fightCount} fights.
        </strong>{" "}
        Draws {share(draws)}, of which out of time {share(outOfTime)}. Half were decided within{" "}
        {seconds.median.toFixed(0)}s, and most took {seconds.short.toFixed(0)} to{" "}
        {seconds.long.toFixed(0)}s.
      </p>
      <table>
        <thead>
          <tr>
            <th>Fighter</th>
            <th>Wins</th>
            <th>Attacks</th>
            <th>Landed</th>
            <th>Damage per hit</th>
            <th>Counters</th>
            <th>Skillful moves</th>
            <th>Hits from behind</th>
            <th>Taken from behind</th>
            <th>Taken resting</th>
            <th>Flanked</th>
            <th>Looks behind</th>
            <th>Rampages</th>
            {intentions.map((intention) => (
              <th key={intention}>{intention}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {fighters.map((fighter) => (
            <tr key={fighter.fighterId}>
              <th>{fighter.name}</th>
              <td>
                <strong>{share(fighter.wins)}</strong>
              </td>
              <td>{fighter.attacksPerFight.toFixed(1)}</td>
              <td>{asPercentage(fighter.shareOfAttacksLanded)}</td>
              <td>{fighter.damagePerLandedAttack.toFixed(1)}</td>
              <td>{fighter.counterattacksPerFight.toFixed(1)}</td>
              <td>{fighter.skillfulMovesPerFight.toFixed(1)}</td>
              <td>{fighter.attacksFromBehindPerFight.toFixed(1)}</td>
              <td>{fighter.hitsFromBehindPerFight.toFixed(1)}</td>
              <td>{fighter.hitsWhileRestingPerFight.toFixed(1)}</td>
              <td>{asPercentage(fighter.shareOfTimeFlanked)}</td>
              <td>{fighter.looksBehindPerFight.toFixed(1)}</td>
              <td>{fighter.rampagesPerFight.toFixed(1)}</td>
              {intentions.map((intention) => (
                <td key={intention}>{asPercentage(fighter.shareOfTimeByIntention[intention])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Attacks, counters, skillful moves, hits, looks and rampages are per fight. A counter is an
        attack landed just after a block or a dodge. Flanked, and the last columns, are shares of
        their time.
      </p>
    </div>
  );
}
