import { findFace } from "@/client/ui/in-game/fighter-art/find-face";
import { findFighterPortrait } from "@/client/ui/in-game/fighter-art/find-fighter-portrait";
import { useFighterArt } from "@/client/ui/in-game/fighter-art/use-fighter-art";
import type { Point } from "@/fight-simulation/arena";
import type { FightRecording } from "@/shared-types/game/fight-recording";
import type { FighterIdentity } from "@/shared-types/game/fighter";
import type { FighterPortrait } from "@/shared-types/game/portrait";
import { chooseFighterFrame } from "./choose-fighter-frame";
import { listCallouts } from "./describe-fight";
import styles from "./fight-scene.module.scss";
import { readFighterColour } from "./fighter-colours";
import {
  fallenFrames,
  FighterFigure,
  FighterName,
  FighterShadowGradient,
  standingHeight,
} from "./fighter-figure";
import { followFight, readFightersInVenue } from "./follow-fight";
import type { FighterAtTime } from "./read-fight-at";
import { Spectators } from "./venues/crowd/spectators";
import type { VenueName } from "./venues/fight-venues";
import { NearFence } from "./venues/near-fence";
import { VenueRoom } from "./venues/venue-room";
import { WallClock } from "./venues/wall-clock";

// How high the face of a plain figure is, as a share of their height.
const plainFaceHeight = 0.88;

// The arena at one moment of a recorded fight. It draws whatever time it is given, and knows nothing
// about bets, weeks or the server, so anything can use it to show a fight.
export function FightScene({
  recording,
  milliseconds,
  venue,
  crowdSeed,
  identities = [],
  showsPlainFigures = false,
}: {
  recording: FightRecording;
  milliseconds: number;
  venue: VenueName;
  // Decides when the crowd reacts. Everybody who watches together needs the same one.
  crowdSeed: number;
  // Who looks like whom. Anybody who is not in here gets a look that follows from their id.
  identities?: FighterIdentity[];
  // For comparing the art with the figures it replaced.
  showsPlainFigures?: boolean;
}) {
  const portraits = recording.fighters.map(({ id }) =>
    findFighterPortrait(id, identities.find((identity) => identity.id === id)?.portrait),
  );
  const readyPortraits = useFighterArt(portraits);
  const { centreX, centreY, width, height } = followFight(recording, milliseconds, venue);
  // Whoever stands lower on the screen is nearer, so they are drawn last. The fallen lie underneath.
  const fighters = readFightersInVenue(recording, milliseconds, venue)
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
      <VenueRoom venue={venue} />
      <WallClock venue={venue} milliseconds={milliseconds} />
      {fighters.map(({ fighterAtTime, colour, portrait }) => (
        <FighterFigure
          key={fighterAtTime.fighter.id}
          fighterAtTime={fighterAtTime}
          colour={colour}
          portrait={portrait}
        />
      ))}
      <NearFence venue={venue} faces={fighters.flatMap(findFaceInVenue)} />
      <Spectators
        venue={venue}
        milliseconds={milliseconds}
        isFightOn={milliseconds >= 0 && milliseconds < recording.durationMilliseconds}
        seed={crowdSeed}
      />
      {fighters.map(({ fighterAtTime, colour }) => (
        <FighterName key={fighterAtTime.fighter.id} fighterAtTime={fighterAtTime} colour={colour} />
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

// Nothing for the fallen, who may lie behind the fence.
function findFaceInVenue({
  fighterAtTime,
  portrait,
}: {
  fighterAtTime: FighterAtTime;
  portrait: FighterPortrait | null;
}): Point[] {
  const { x, y, facing } = fighterAtTime;
  const frame = chooseFighterFrame(fighterAtTime);
  if (fighterAtTime.pose === "knocked-out" || fallenFrames.includes(frame)) return [];
  if (portrait === null) return [{ x, y: y + standingHeight * plainFaceHeight }];
  const { across, up } = findFace(portrait, frame, facing);
  return [{ x: x + across * standingHeight, y: y + up * standingHeight }];
}

function readDepth({ y, pose }: { y: number; pose: string }): number {
  return -y - (pose === "knocked-out" ? 1000 : 0);
}
