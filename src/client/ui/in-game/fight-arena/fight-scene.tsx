import { findFighterLook } from "@/client/ui/in-game/fighter-art/find-fighter-look";
import {
  isModelGeneration,
  readModelName,
} from "@/client/ui/in-game/fighter-generations/model-3d/model-files";
import { useFighterModels } from "@/client/ui/in-game/fighter-generations/model-3d/load-fighter-model";
import { ModelInArena } from "@/client/ui/in-game/fighter-generations/model-3d/model-in-arena";
import {
  DrawnFighter,
  drawnContactDistances,
  findDrawnFace,
} from "@/client/ui/in-game/fighter-generations/drawn-2d/drawn-fighter";
import {
  modelContactDistances,
  modelFace,
} from "@/client/ui/in-game/fighter-generations/model-3d/model-measurements";
import { useFighterArt } from "@/client/ui/in-game/fighter-art/use-fighter-art";
import { isBattleRoyale } from "@/shared-game-rules/fight-sizes";
import type { FightRecording } from "@/shared-types/game/fight-recording";
import type { FighterIdentity } from "@/shared-types/game/fighter";
import type { FighterLook } from "@/shared-types/game/fighter-look";
import type { ManagerIdentity } from "@/shared-types/game/win-conditions";
import { fallInsideCage } from "./fall-inside-cage";
import styles from "./fight-scene.module.scss";
import { FighterName, FighterShadowGradient, standingHeight } from "./fighter-figure";
import {
  followFight,
  readFightersInVenue,
  type CameraView,
  type FighterInVenue,
} from "./follow-fight";
import { placeNames } from "./place-names";
import { readReach, type FighterAtTime } from "./read-fight-at";
import type { ReactNode } from "react";
import { measureStepToContact } from "./step-to-contact";
import { ManagersInCrowd } from "./venues/crowd/managers-in-crowd";
import { Spectators } from "./venues/crowd/spectators";
import type { VenueName } from "./venues/fight-venues";
import { NearFence, type FaceInVenue } from "./venues/near-fence";
import { venueSize } from "./venues/painted-pixels";
import { VenueRoom } from "./venues/venue-room";
import { WallClock } from "./venues/wall-clock";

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
  managers = [],
  showsPlainFigures = false,
}: {
  recording: FightRecording;
  milliseconds: number;
  venue: VenueName;
  // Decides when the crowd reacts. Everybody who watches together needs the same one.
  crowdSeed: number;
  // Who looks like whom. Anybody who is not in here gets a look that follows from their id.
  identities?: FighterIdentity[];
  // Who is watching from the crowd.
  managers?: ManagerIdentity[];
  // For comparing the art with the figures it replaced.
  showsPlainFigures?: boolean;
}) {
  const looks = recording.fighters.map(({ id }) =>
    findFighterLook(id, identities.find((identity) => identity.id === id)?.portrait),
  );
  const isArtReady = useFighterArt(looks);
  const models = useFighterModels(looks.map(readModelName).filter((name) => name !== null));
  const camera = followFight(recording, milliseconds, venue);
  const { centreX, centreY, width, height } = camera;
  // Whoever stands lower on the screen is nearer, so they are drawn last. The fallen lie underneath.
  const fighters = readFightersInVenue(recording, milliseconds, venue)
    .map((fighterAtTime, index) => {
      let look = !showsPlainFigures && isArtReady(looks[index]) ? looks[index] : null;
      // A stick figure for the moment it takes the 3D model to arrive.
      const modelName = look && readModelName(look);
      if (modelName && !models[modelName]) look = null;
      return { fighterAtTime: fallInsideCage(fighterAtTime, look, venue), look };
    })
    .toSorted((one, other) => readDepth(one.fighterAtTime) - readDepth(other.fighterAtTime));
  const viewBox = [centreX - width / 2, -centreY - height / 2, width, height]
    .map((value) => value.toFixed(1))
    .join(" ");

  const nameHeight = width * (isBattleRoyale(fighters.length) ? battleRoyaleNameSize : nameSize);

  // A 3D fighter is drawn on a canvas, so the drawing is split around each one, to keep whoever is
  // nearer in front.
  const layers: ReactNode[] = [];
  let drawing: ReactNode[] = [
    <VenueRoom key="room" venue={venue} />,
    <ManagersInCrowd key="managers" venue={venue} managers={managers} />,
    <WallClock key="clock" venue={venue} milliseconds={milliseconds} />,
  ];
  function finishDrawing(): void {
    layers.push(
      <svg key={layers.length} className={styles.wholeLayer} viewBox={viewBox}>
        {layers.length === 0 && <FighterShadowGradient />}
        {drawing}
      </svg>,
    );
    drawing = [];
  }

  for (const { fighterAtTime, look } of fighters) {
    const { id } = fighterAtTime.fighter;
    const stepAcross = findStepToContact(recording, fighterAtTime, venue, look);
    const modelName = look && readModelName(look);
    const model = modelName ? models[modelName] : undefined;
    if (look && modelName && model !== undefined) {
      finishDrawing();
      layers.push(
        <ModelInArena
          key={id}
          model={model}
          modelName={modelName}
          body={look.body}
          fighterAtTime={fighterAtTime}
          camera={camera}
          stepAcross={stepAcross}
        />,
      );
    } else {
      drawing.push(
        <DrawnFighter
          key={id}
          fighterAtTime={fighterAtTime}
          look={look}
          scale={fighterAtTime.scale}
          stepAcross={stepAcross}
        />,
      );
    }
  }
  drawing.push(
    <NearFence key="fence" venue={venue} faces={fighters.flatMap(findFaceInVenue)} />,
    <Spectators
      key="spectators"
      venue={venue}
      milliseconds={milliseconds}
      isFightOn={milliseconds >= 0 && milliseconds < recording.durationMilliseconds}
      seed={crowdSeed}
    />,
    ...placeNames(
      fighters.map(({ fighterAtTime }) => fighterAtTime),
      nameHeight,
    ).map(({ fighterAtTime, x, y }) => (
      <FighterName
        key={`name-${fighterAtTime.fighter.id}`}
        fighterAtTime={fighterAtTime}
        x={x}
        y={y}
        size={nameHeight}
      />
    )),
  );
  finishDrawing();

  return (
    <div
      className={styles.scene}
      style={{ maskImage: fadeOutsideRoom(camera) }}
      role="img"
      aria-label="The fight"
    >
      {layers}
    </div>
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
  look: FighterLook | null,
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
    (look && isModelGeneration(look.generation) ? modelContactDistances : drawnContactDistances)[
      strike.kind
    ],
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
  const { x, y, facing, scale, pose } = fighterAtTime;
  const height = standingHeight * scale;
  const face =
    look && isModelGeneration(look.generation)
      ? pose === "knocked-out"
        ? null
        : modelFace
      : findDrawnFace(fighterAtTime, look);
  if (face === null) return [];
  const across = face.across * height;
  return [{ x: x + (facing === "left" ? -across : across), y: y + face.up * height, scale }];
}

function readDepth({ y, pose }: { y: number; pose: string }): number {
  return -y - (pose === "knocked-out" ? 1000 : 0);
}
