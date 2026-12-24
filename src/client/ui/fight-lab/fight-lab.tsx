"use client";

import { useState } from "react";
import { DevPageHeader } from "@/client/ui/dev-dashboard/dev-page-header";
import type { FightSetup } from "@/fight-simulation/fight-state";
import { ContenderEditor } from "./contender-editor";
import { createContender, createStartingContenders } from "./contenders";
import styles from "./fight-lab.module.scss";
import { FighterGallery } from "./fighter-gallery";
import { MeasureManyFights } from "./measure-many-fights";
import { WatchFight } from "./watch-fight";

const maximumContenders = 10;

type Experiment = { kind: "watch" | "measure"; number: number; setup: FightSetup };

// Set up any fight, then watch it or run it a thousand times. It all happens in this browser, with
// the same simulation the game uses.
export function FightLab() {
  const [contenders, setContenders] = useState(createStartingContenders);
  const [addedCount, setAddedCount] = useState(contenders.length);
  // Only the lab shows Ash. Two of him, so that he can be seen fighting himself.
  const [idsDrawnAsAsh, setIdsDrawnAsAsh] = useState(() =>
    contenders.slice(0, 2).map(({ id }) => id),
  );
  const [seed, setSeed] = useState(1);
  const [showsGallery, setShowsGallery] = useState(false);
  const [experiment, setExperiment] = useState<Experiment>();

  function start(kind: Experiment["kind"], chosenSeed: number): void {
    setSeed(chosenSeed);
    setExperiment({
      kind,
      number: (experiment?.number ?? 0) + 1,
      setup: { seed: chosenSeed, entrants: contenders, maximumSeconds: 120 },
    });
  }

  function addContender(): void {
    setContenders([...contenders, createContender(addedCount)]);
    setAddedCount(addedCount + 1);
  }

  function drawAsAsh(id: string, isDrawnAsAsh: boolean): void {
    const otherIds = idsDrawnAsAsh.filter((otherId) => otherId !== id);
    setIdsDrawnAsAsh(isDrawnAsAsh ? [...otherIds, id] : otherIds);
  }

  return (
    <div className={styles.lab}>
      <DevPageHeader title="Fight lab" backTo="/dashboard" />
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
        <button
          type="button"
          aria-pressed={showsGallery}
          onClick={() => setShowsGallery(!showsGallery)}
        >
          Fighter art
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

      {showsGallery && <FighterGallery />}
      {experiment?.kind === "watch" && (
        <WatchFight
          key={experiment.number}
          setup={experiment.setup}
          idsDrawnAsAsh={idsDrawnAsAsh}
        />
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
            isDrawnAsAsh={idsDrawnAsAsh.includes(contender.id)}
            onDrawAsAsh={(isDrawnAsAsh) => drawAsAsh(contender.id, isDrawnAsAsh)}
            onChange={(changed) => setContenders(contenders.with(index, changed))}
            onRemove={() => setContenders(contenders.filter(({ id }) => id !== contender.id))}
          />
        ))}
      </div>
      {contenders.length < maximumContenders && (
        <div className={styles.conditions}>
          <button type="button" onClick={addContender}>
            Add fighter
          </button>
        </div>
      )}
    </div>
  );
}
