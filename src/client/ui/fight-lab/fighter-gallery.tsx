import { Fragment, useState } from "react";
import {
  chooseFighterFrame,
  holdingAnInjury,
  readMotionFrame,
} from "@/client/ui/in-game/fight-arena/choose-fighter-frame";
import {
  FighterFigure,
  FighterName,
  FighterShadowGradient,
} from "@/client/ui/in-game/fight-arena/fighter-figure";
import type { FighterAtTime } from "@/client/ui/in-game/fight-arena/read-fight-at";
import { FighterFace } from "@/client/ui/in-game/fighter-art/fighter-face";
import { nameLook, type FighterLook } from "@/client/ui/in-game/fighter-art/fighter-look";
import { useFighterArt } from "@/client/ui/in-game/fighter-art/use-fighter-art";
import type { Facing, FighterMood, FighterPose } from "@/shared-types/game/fight-recording";
import { fighterPortraits, oneBodyPortraits } from "@/shared-types/game/portrait";
import styles from "./fight-lab.module.scss";
import { PlaybackControls, usePlayback } from "./playback";

const poseMilliseconds: Record<FighterPose, number> = {
  standing: 4000,
  walking: 4000,
  running: 4000,
  "backing-away": 4000,
  "punch-wind-up": 130,
  punching: 450,
  "kick-wind-up": 250,
  kicking: 610,
  defending: 700,
  blocking: 720,
  dodging: 700,
  "taking-hit": 720,
  recovering: 4000,
  "being-sick": 2000,
  flinching: 600,
  "knocked-out": 2000,
  victorious: 2500,
};

const unitsPerSecond: Partial<Record<FighterPose, number>> = {
  walking: 63,
  running: 87,
  "backing-away": 44,
};

const moods: FighterMood[] = ["normal", "rampaging", "hallucinating"];
const highestSpirit = 5;
const nameSize = 11;

type PlacedLook = { name: string; look: FighterLook; x: number; y: number };

const spaceBetweenFighters = 120;
const spaceBetweenRows = 125;
const steps = [0, 1, 2, 3, 4];

// The men painted with one body at the top. Under them Rook on every body, from skinny to huge going
// down, and from soft to toned going across.
const gallery: PlacedLook[] = [
  ...oneBodyPortraits.map((portrait, column) => ({
    name: portrait.replace("fighter-", ""),
    look: { portrait, physique: { size: 2, tone: 2 } },
    x: column * spaceBetweenFighters,
    y: 0,
  })),
  ...steps.flatMap((size) =>
    steps.map((tone): PlacedLook => ({
      name: `size ${size + 1}, tone ${tone + 1}`,
      look: { portrait: "fighter-rook", physique: { size, tone } },
      // Halfway between the six above.
      x: (tone + 0.5) * spaceBetweenFighters,
      y: -(size + 1) * spaceBetweenRows,
    })),
  ),
];
const galleryLooks = gallery.map(({ look }) => look);

type Choice = {
  pose: FighterPose | "injured";
  mood: FighterMood;
  facing: Facing;
  spirit: number;
  isTired: boolean;
};

// All the fighter art in any pose, without a fight. Nothing here is simulated.
export function FighterGallery() {
  const [choice, setChoice] = useState<Choice>({
    pose: "standing",
    mood: "normal",
    facing: "right",
    spirit: 3,
    isTired: false,
  });
  const { pose, mood, facing, spirit, isTired } = choice;
  const readyLooks = useFighterArt(galleryLooks);

  function change(changes: Partial<Choice>): void {
    setChoice({ ...choice, ...changes });
  }

  return (
    <div>
      <div className={styles.controls}>
        <select
          aria-label="Pose"
          value={pose}
          onChange={({ target }) => change({ pose: target.value as Choice["pose"] })}
        >
          {[...Object.keys(poseMilliseconds), "injured"].map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select
          aria-label="Mood"
          value={mood}
          onChange={({ target }) => change({ mood: target.value as FighterMood })}
        >
          {moods.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => change({ facing: facing === "right" ? "left" : "right" })}
        >
          Turn round
        </button>
        <button type="button" aria-pressed={isTired} onClick={() => change({ isTired: !isTired })}>
          Low energy
        </button>
        <input
          type="range"
          aria-label="Spirit"
          min={0}
          max={highestSpirit}
          value={spirit}
          onChange={({ target }) => change({ spirit: Number(target.value) })}
        />
        <output>Spirit {spirit}</output>
      </div>
      <PosingFighters key={`${pose}-${mood}`} choice={choice} readyLooks={readyLooks} />
      <div className={styles.faces}>
        {fighterPortraits.map((portrait) => (
          <FighterFace key={portrait} portrait={portrait} spirit={spirit} />
        ))}
      </div>
    </div>
  );
}

function PosingFighters({
  choice,
  readyLooks,
}: {
  choice: Choice;
  readyLooks: ReadonlySet<string>;
}) {
  const pose = choice.pose === "injured" ? "standing" : choice.pose;
  const playback = usePlayback(poseMilliseconds[pose]);
  const { milliseconds } = playback;

  return (
    <>
      <svg
        className={styles.gallery}
        viewBox={`${-spaceBetweenFighters / 2} -125 ${oneBodyPortraits.length * spaceBetweenFighters} ${(steps.length + 1) * spaceBetweenRows + 25}`}
        role="img"
        aria-label="All the fighters"
      >
        <FighterShadowGradient />
        {gallery.map((placedLook) => {
          const { name, look, x, y } = placedLook;
          const fighterAtTime = poseFighter(placedLook, choice, pose, milliseconds);
          return (
            <Fragment key={name}>
              <FighterFigure
                fighterAtTime={fighterAtTime}
                look={readyLooks.has(nameLook(look)) ? look : null}
                frame={
                  choice.pose === "injured"
                    ? readMotionFrame(holdingAnInjury, milliseconds)
                    : chooseFighterFrame(fighterAtTime)
                }
              />
              <FighterName fighterAtTime={fighterAtTime} x={x} y={y} size={nameSize} />
            </Fragment>
          );
        })}
      </svg>
      <PlaybackControls playback={playback} label="Time in the pose" />
    </>
  );
}

function poseFighter(
  { name, x, y }: PlacedLook,
  { mood, facing, spirit, isTired }: Choice,
  pose: FighterPose,
  milliseconds: number,
): FighterAtTime {
  return {
    fighter: {
      id: name,
      name,
      build: "ordinary",
      moments: [],
      path: [],
    },
    at: 0,
    pose,
    previousPose: "standing",
    millisecondsInPose: milliseconds,
    poseMilliseconds: poseMilliseconds[pose],
    millisecondsInMood: milliseconds,
    contact: null,
    distanceInPose: ((unitsPerSecond[pose] ?? 0) * milliseconds) / 1000,
    facing,
    mood,
    stamina: 1,
    energy: isTired ? 0.1 : 1,
    spirit,
    x,
    y,
  };
}
