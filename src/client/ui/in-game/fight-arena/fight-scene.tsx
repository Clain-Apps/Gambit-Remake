import { arenaCorners } from "@/fight-simulation/arena";
import type { FightRecording } from "@/shared-types/game/fight-recording";
import { listCallouts } from "./describe-fight";
import styles from "./fight-scene.module.scss";
import { readFighterColour } from "./fighter-colours";
import { followFight } from "./follow-fight";
import { PlaceholderFighter } from "./placeholder-fighter";
import { readFightersAt } from "./read-fight-at";

const matCorners = arenaCorners.map(({ x, y }) => `${x},${-y}`).join(" ");

// The arena at one moment of a recorded fight. It draws whatever time it is given, and knows nothing
// about bets, weeks or the server, so anything can use it to show a fight.
export function FightScene({
  recording,
  milliseconds,
}: {
  recording: FightRecording;
  milliseconds: number;
}) {
  const { centreX, centreY, width, height } = followFight(recording, milliseconds);
  // Whoever stands lower on the screen is nearer, so they are drawn last. The fallen lie underneath.
  const fighters = readFightersAt(recording, milliseconds)
    .map((fighterAtTime, index) => ({ fighterAtTime, colour: readFighterColour(index) }))
    .toSorted((one, other) => readDepth(one.fighterAtTime) - readDepth(other.fighterAtTime));
  const viewBox = [centreX - width / 2, -centreY - height / 2, width, height]
    .map((value) => value.toFixed(1))
    .join(" ");

  return (
    <svg className={styles.scene} viewBox={viewBox} role="img" aria-label="The fight">
      <polygon className={styles.apron} points={matCorners} />
      <polygon className={styles.mat} points={matCorners} />
      <polygon className={styles.matCentre} points={matCorners} />
      {fighters.map(({ fighterAtTime, colour }) => (
        <PlaceholderFighter
          key={fighterAtTime.fighter.id}
          fighterAtTime={fighterAtTime}
          colour={colour}
        />
      ))}
      {listCallouts(recording, milliseconds).map(({ fighterId, word, age, isHit }) => {
        const target = fighters.find(({ fighterAtTime }) => fighterAtTime.fighter.id === fighterId);
        if (target === undefined) return null;
        const { x, y } = target.fighterAtTime;
        return (
          <text
            key={`${fighterId}-${word}`}
            className={styles.callout}
            data-hit={isHit || undefined}
            x={x}
            y={-y - 62 - age * 22}
            opacity={1 - age ** 2}
          >
            {word}
          </text>
        );
      })}
    </svg>
  );
}

function readDepth({ y, pose }: { y: number; pose: string }): number {
  return -y - (pose === "knocked-out" ? 1000 : 0);
}
