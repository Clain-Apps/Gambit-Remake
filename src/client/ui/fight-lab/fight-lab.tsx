"use client";

import { useState } from "react";
import type { FightEntrant, FightSetup } from "@/fight-simulation/fight-state";
import { ContenderEditor } from "./contender-editor";
import { createContender, exampleNames } from "./contenders";
import styles from "./fight-lab.module.scss";
import { MeasureManyFights } from "./measure-many-fights";
import { WatchFight } from "./watch-fight";

const maximumContenders = 10;
const startingExamples = ["Reckless brute", "Opportunist", "Coward", "Ordinary"];

type Experiment = { kind: "watch" | "measure"; number: number; setup: FightSetup };

// Set up any fight, then watch it or run it a thousand times. It all happens in this browser, with
// the same simulation the game uses.
export function FightLab() {
  const [contenders, setContenders] = useState<FightEntrant[]>(() =>
    startingExamples.map((name, index) => createContender(name, `contender-${index}`)),
  );
  const [addedCount, setAddedCount] = useState(contenders.length);
  const [seed, setSeed] = useState(1);
  const [experiment, setExperiment] = useState<Experiment>();

  function start(kind: Experiment["kind"], chosenSeed: number): void {
    setSeed(chosenSeed);
    setExperiment({
      kind,
      number: (experiment?.number ?? 0) + 1,
      setup: { seed: chosenSeed, entrants: contenders, maximumSeconds: 120 },
    });
  }

  function addContender(exampleName: string): void {
    setContenders([...contenders, createContender(exampleName, `contender-${addedCount}`)]);
    setAddedCount(addedCount + 1);
  }

  return (
    <div className={styles.lab}>
      <h1>Fight lab</h1>
      <div className={styles.controls}>
        <button type="button" data-emphasis="primary" onClick={() => start("watch", seed)}>
          Watch fight {seed}
        </button>
        <button type="button" onClick={() => start("watch", seed + 1)}>
          Next fight
        </button>
        <button type="button" onClick={() => start("measure", seed)}>
          Run 1,000 fights
        </button>
        <label className={styles.seed}>
          Fight number
          <input
            type="number"
            min={0}
            value={seed}
            onChange={({ target }) => setSeed(Math.max(0, Math.floor(Number(target.value))))}
          />
        </label>
      </div>

      {experiment?.kind === "watch" && (
        <WatchFight key={experiment.number} setup={experiment.setup} />
      )}
      {experiment?.kind === "measure" && (
        <MeasureManyFights key={experiment.number} setup={experiment.setup} />
      )}

      <h2>Fighters</h2>
      <div className={styles.contenders}>
        {contenders.map((contender, index) => (
          <ContenderEditor
            key={contender.id}
            contender={contender}
            index={index}
            onChange={(changed) => setContenders(contenders.with(index, changed))}
            onRemove={() => setContenders(contenders.filter(({ id }) => id !== contender.id))}
          />
        ))}
      </div>
      {contenders.length < maximumContenders && (
        <div className={styles.conditions}>
          <span>Add:</span>
          {exampleNames.map((name) => (
            <button key={name} type="button" onClick={() => addContender(name)}>
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
