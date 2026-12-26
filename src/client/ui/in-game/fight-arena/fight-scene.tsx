import { findFighterLook } from "@/client/ui/in-game/fighter-art/find-fighter-look";
import {
  groundY,
  measureFrame,
  standingPixels,
} from "@/client/ui/in-game/fighter-art/painted-poses";
import { useFighterArt } from "@/client/ui/in-game/fighter-art/use-fighter-art";
import { isBattleRoyale } from "@/shared-game-rules/fight-sizes";
import type { FightRecording } from "@/shared-types/game/fight-recording";
import type { FighterIdentity } from "@/shared-types/game/fighter";
import type { FighterLook } from "@/shared-types/game/fighter-look";
import { chooseFighterFrame } from "./choose-fighter-frame";
import { fallInsideCage } from "./fall-inside-cage";
import styles from "./fight-scene.module.scss";
import {
  fallenFrames,
  FighterFigure,
  FighterName,
  FighterShadowGradient,
  standingHeight,
} from "./fighter-figure";
import {
  followFight,
  readFightersInVenue,
  type CameraView,
  type FighterInVenue,
} from "./follow-fight";
import { placeNames } from "./place-names";
import { readReach } from "./read-body-motion";
import type { FighterAtTime } from "./read-fight-at";
import { measureStepToContact } from "./step-to-contact";
import { Spectators } from "./venues/crowd/spectators";
import type { VenueName } from "./venues/fight-venues";
import { NearFence, type FaceInVenue } from "./venues/near-fence";
import { venueSize } from "./venues/painted-pixels";
import { VenueRoom } from "./venues/venue-room";
import { WallClock } from "./venues/wall-clock";

// How high the face of a plain figure is, as a share of their height.
const plainFaceHeight = 0.88;

// As a share of what the camera sees, so that names are as easy to read from far away.
const nameSize = 0.042;
// With so many fighters, larger names would cover each other.
const battleRoyaleNameSize = 0.03;

// How much of the view the room takes to fade into whatever is around it.
const fadeHeight = 0.1;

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
  const looks = recording.fighters.map(({ id }) =>
    findFighterLook(id, identities.find((identity) => identity.id === id)?.portrait),
  );
  const isArtReady = useFighterArt(looks);
  const camera = followFight(recording, milliseconds, venue);
  const { centreX, centreY, width, height } = camera;
  // Whoever stands lower on the screen is nearer, so they are drawn last. The fallen lie underneath.
  const fighters = readFightersInVenue(recording, milliseconds, venue)
    .map((fighterAtTime, index) => {
      const look = !showsPlainFigures && isArtReady(looks[index]) ? looks[index] : null;
      return { fighterAtTime: fallInsideCage(fighterAtTime, look !== null, venue), look };
    })
    .toSorted((one, other) => readDepth(one.fighterAtTime) - readDepth(other.fighterAtTime));
  const viewBox = [centreX - width / 2, -centreY - height / 2, width, height]
    .map((value) => value.toFixed(1))
    .join(" ");

  const nameHeight = width * (isBattleRoyale(fighters.length) ? battleRoyaleNameSize : nameSize);

  return (
    <svg
      className={styles.scene}
      style={{ maskImage: fadeOutsideRoom(camera) }}
      viewBox={viewBox}
      role="img"
      aria-label="The fight"
    >
      <FighterShadowGradient />
      <VenueRoom venue={venue} />
      <WallClock venue={venue} milliseconds={milliseconds} />
      {fighters.map(({ fighterAtTime, look }) => (
        <FighterFigure
          key={fighterAtTime.fighter.id}
          fighterAtTime={fighterAtTime}
          look={look}
          scale={fighterAtTime.scale}
          stepAcross={findStepToContact(recording, fighterAtTime, venue)}
        />
      ))}
      <NearFence venue={venue} faces={fighters.flatMap(findFaceInVenue)} />
      <Spectators
        venue={venue}
        milliseconds={milliseconds}
        isFightOn={milliseconds >= 0 && milliseconds < recording.durationMilliseconds}
        seed={crowdSeed}
      />
      {placeNames(
        fighters.map(({ fighterAtTime }) => fighterAtTime),
        nameHeight,
      ).map(({ fighterAtTime, x, y }) => (
        <FighterName
          key={fighterAtTime.fighter.id}
          fighterAtTime={fighterAtTime}
          x={x}
          y={y}
          size={nameHeight}
        />
      ))}
    </svg>
  );
}

// Hides everything above and below the picture of the room, with soft edges.
function fadeOutsideRoom({ centreY, height }: CameraView): string {
  const start = Math.max(0, 0.5 - (venueSize.height - centreY) / height);
  const end = Math.min(1, 0.5 + centreY / height);
  const stops = [
    `transparent ${toPercentage(start)}`,
    `black ${toPercentage(start + fadeHeight)}`,
    `black ${toPercentage(end - fadeHeight)}`,
    `transparent ${toPercentage(end)}`,
  ];
  return `linear-gradient(${stops.join(", ")})`;
}

function toPercentage(share: number): string {
  return `${(share * 100).toFixed(1)}%`;
}

// Taken with the arm or leg as it goes out, and taken back with it. A dodged or missed attack needs no
// step.
function findStepToContact(
  recording: FightRecording,
  fighterAtTime: FighterAtTime,
  venue: VenueName,
): number {
  const { fighter, contact, strike } = fighterAtTime;
  if (contact === null || strike === null) return 0;
  const fightersAtContact = readFightersInVenue(recording, contact.at, venue);
  const attacker = fightersAtContact.find((other) => other.fighter.id === fighter.id);
  const target = fightersAtContact.find((other) => other.fighter.id === contact.struckId);
  if (attacker === undefined || target === undefined) return 0;
  const step = measureStepToContact(
    attacker,
    target,
    standingHeight * attacker.scale,
    chooseFighterFrame(fighterAtTime),
  );
  return step * readReach(strike);
}

// Nothing for the fallen, who may lie behind the fence.
function findFaceInVenue({
  fighterAtTime,
  look,
}: {
  fighterAtTime: FighterInVenue;
  look: FighterLook | null;
}): FaceInVenue[] {
  const { x, y, facing, scale } = fighterAtTime;
  const height = standingHeight * scale;
  const frame = chooseFighterFrame(fighterAtTime);
  if (fighterAtTime.pose === "knocked-out" || fallenFrames.includes(frame)) return [];
  if (look === null) return [{ x, y: y + height * plainFaceHeight, scale }];
  const { face, feetX } = measureFrame(frame);
  const forwards = ((face.x - feetX) / standingPixels) * height;
  const up = ((groundY - face.y) / standingPixels) * height;
  return [{ x: x + (facing === "left" ? -forwards : forwards), y: y + up, scale }];
}

function readDepth({ y, pose }: { y: number; pose: string }): number {
  return -y - (pose === "knocked-out" ? 1000 : 0);
}
