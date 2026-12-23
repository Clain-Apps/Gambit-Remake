import { findFighterPortrait } from "@/client/ui/in-game/fighter-art/find-fighter-portrait";
import { useFighterArt } from "@/client/ui/in-game/fighter-art/use-fighter-art";
import { arenaCorners } from "@/fight-simulation/arena";
import type { FightRecording } from "@/shared-types/game/fight-recording";
import type { FighterIdentity } from "@/shared-types/game/fighter";
import { listCallouts } from "./describe-fight";
import styles from "./fight-scene.module.scss";
import { readFighterColour } from "./fighter-colours";
import { FighterFigure, FighterShadowGradient } from "./fighter-figure";
import { followFight } from "./follow-fight";
import { readFightersAt } from "./read-fight-at";

const matCorners = arenaCorners.map(({ x, y }) => `${x},${-y}`).join(" ");

// The arena at one moment of a recorded fight. It draws whatever time it is given, and knows nothing
// about bets, weeks or the server, so anything can use it to show a fight.
export function FightScene({
  recording,
  milliseconds,
  identities = [],
  showsPlainFigures = false,
}: {
  recording: FightRecording;
  milliseconds: number;
  // Who looks like whom. Anybody who is not in here gets a look that follows from their id.
  identities?: FighterIdentity[];
  // For comparing the art with the figures it replaced.
  showsPlainFigures?: boolean;
}) {
  const portraits = recording.fighters.map(({ id }) =>
    findFighterPortrait(id, identities.find((identity) => identity.id === id)?.portrait),
  );
  const readyPortraits = useFighterArt(portraits);
  const { centreX, centreY, width, height } = followFight(recording, milliseconds);
  // Whoever stands lower on the screen is nearer, so they are drawn last. The fallen lie underneath.
  const fighters = readFightersAt(recording, milliseconds)
    .map((fighterAtTime, index) => {
      const isPainted = !showsPlainFigures && readyPortraits.has(portraits[index]);
      return {
        fighterAtTime,
        colour: readFighterColour(index),
        portrait: isPainted ? portraits[index] : null,
      };
    })
    .toSorted((one, other) => readDepth(one.fighterAtTime) - readDepth(other.fighterAtTime));
  const viewBox = [centreX - width / 2, -centreY - height / 2, width, height]
    .map((value) => value.toFixed(1))
    .join(" ");

  return (
    <svg className={styles.scene} viewBox={viewBox} role="img" aria-label="The fight">
      <FighterShadowGradient />
      <polygon className={styles.apron} points={matCorners} />
      <polygon className={styles.mat} points={matCorners} />
      <polygon className={styles.matCentre} points={matCorners} />
      {fighters.map(({ fighterAtTime, colour, portrait }) => (
        <FighterFigure
          key={fighterAtTime.fighter.id}
          fighterAtTime={fighterAtTime}
          colour={colour}
          portrait={portrait}
        />
      ))}
      {listCallouts(recording, milliseconds).map(({ fighterId, word, age, isHit }, index) => {
        const target = fighters.find(({ fighterAtTime }) => fighterAtTime.fighter.id === fighterId);
        if (target === undefined) return null;
        const { x, y } = target.fighterAtTime;
        return (
          <text
            // Two people can land the same blow on one fighter at once.
            key={`${fighterId}-${word}-${index}`}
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
