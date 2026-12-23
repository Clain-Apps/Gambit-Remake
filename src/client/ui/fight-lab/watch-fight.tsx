import { useEffect, useMemo, useState } from "react";
import type { FightSetup } from "@/fight-simulation/fight-state";
import { simulateFight } from "@/fight-simulation/simulate-fight";
import { describeFighter, readCommentary } from "@/client/ui/in-game/fight-arena/describe-fight";
import { FightScene } from "@/client/ui/in-game/fight-arena/fight-scene";
import { readFighterColour } from "@/client/ui/in-game/fight-arena/fighter-colours";
import { readFighterAt } from "@/client/ui/in-game/fight-arena/read-fight-at";
import styles from "./fight-lab.module.scss";
import { FighterThoughts } from "./fighter-thoughts";

const speeds = [0.25, 0.5, 1, 2, 4];

// Plays one fight, which can be paused, wound back and slowed down, with a look into one head.
export function WatchFight({ setup }: { setup: FightSetup }) {
  const { recording, decisions } = useMemo(
    () => simulateFight(setup, { keepsDecisions: true }),
    [setup],
  );
  const { durationMilliseconds, fighters } = recording;
  const [milliseconds, setMilliseconds] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [watchedId, setWatchedId] = useState(fighters[0]?.id);
  const isOver = milliseconds >= durationMilliseconds;

  useEffect(() => {
    if (!isPlaying || isOver) return;
    let previousFrameAt = performance.now();
    function showNextFrame(frameAt: number): void {
      const elapsed = Math.max(0, frameAt - previousFrameAt) * speed;
      previousFrameAt = frameAt;
      setMilliseconds((shown) => Math.min(durationMilliseconds, shown + elapsed));
      frame = requestAnimationFrame(showNextFrame);
    }

    let frame = requestAnimationFrame(showNextFrame);
    return () => cancelAnimationFrame(frame);
  }, [isPlaying, isOver, speed, durationMilliseconds]);

  return (
    <div className={styles.watch}>
      <div>
        <FightScene recording={recording} milliseconds={milliseconds} />
        <p role="status" className={styles.commentary}>
          {readCommentary(recording, milliseconds)}
        </p>
        <div className={styles.controls}>
          <button
            type="button"
            data-emphasis="primary"
            onClick={() => {
              if (isOver) setMilliseconds(0);
              setIsPlaying(isOver || !isPlaying);
            }}
          >
            {isOver ? "Replay" : isPlaying ? "Pause" : "Play"}
          </button>
          <input
            type="range"
            aria-label="Time in the fight"
            min={0}
            max={durationMilliseconds}
            value={milliseconds}
            onChange={({ target }) => {
              setIsPlaying(false);
              setMilliseconds(Number(target.value));
            }}
          />
          <output>{(milliseconds / 1000).toFixed(1)}s</output>
          <select
            aria-label="Speed"
            value={speed}
            onChange={({ target }) => setSpeed(Number(target.value))}
          >
            {speeds.map((choice) => (
              <option key={choice} value={choice}>
                {choice}x
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <div className={styles.conditions}>
          {fighters.map((fighter, index) => {
            const state = describeFighter(readFighterAt(fighter, milliseconds));
            return (
              <button
                key={fighter.id}
                type="button"
                aria-pressed={fighter.id === watchedId}
                style={{ color: readFighterColour(index) }}
                onClick={() => setWatchedId(fighter.id)}
              >
                {fighter.name}
                {state !== "" && `: ${state}`}
              </button>
            );
          })}
        </div>
        {fighters.map(
          (fighter) =>
            fighter.id === watchedId && (
              <FighterThoughts
                key={fighter.id}
                fighterAtTime={readFighterAt(fighter, milliseconds)}
                decisions={decisions}
                milliseconds={milliseconds}
              />
            ),
        )}
      </div>
    </div>
  );
}
