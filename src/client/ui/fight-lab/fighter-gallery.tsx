import { Fragment, useState } from "react";
import {
  chooseFighterFrame,
  holdingAnInjury,
  readMotionFrame,
} from "@/client/ui/in-game/fighter-generations/drawn-2d/choose-fighter-frame";
import { FighterName, FighterShadowGradient } from "@/client/ui/in-game/fight-arena/fighter-figure";
import { DrawnFighter } from "@/client/ui/in-game/fighter-generations/drawn-2d/drawn-fighter";
import {
  drawnSprites,
  type DrawnGeneration,
} from "@/client/ui/in-game/fighter-generations/drawn-2d/read-drawn-sprite";
import type { FighterAtTime, Strike } from "@/client/ui/in-game/fight-arena/read-fight-at";
import { sampleLooks } from "@/client/ui/dev-dashboard/sample-looks";
import { chooseTemperExpression } from "@/client/ui/in-game/fighter-art/fighter-expressions";
import { FighterPortrait } from "@/client/ui/in-game/fighter-art/fighter-portrait";
import { useFighterArt } from "@/client/ui/in-game/fighter-art/use-fighter-art";
import type { Facing, FighterMood, FighterPose } from "@/shared-types/game/fight-recording";
import type { FighterLook } from "@/shared-types/game/fighter-look";
import styles from "./fight-lab.module.scss";
import { PlaybackControls, usePlayback } from "./playback";

const poseMilliseconds: Record<FighterPose, number> = {
  standing: 4000,
  walking: 4000,
  running: 4000,
  "backing-away": 4000,
  "punch-wind-up": 130,
  punching: 600,
  "kick-wind-up": 250,
  kicking: 880,
  defending: 700,
  blocking: 720,
  dodging: 700,
  "taking-hit": 720,
  stunned: 500,
  roaring: 420,
  recovering: 4000,
  "feeling-sick": 600,
  "being-sick": 2500,
  flinching: 900,
  "knocked-out": 2000,
  victorious: 2500,
};

const unitsPerSecond: Partial<Record<FighterPose, number>> = {
  walking: 63,
  running: 87,
  "backing-away": 44,
};

const moods: FighterMood[] = ["normal", "rampaging", "hallucinating"];
const looks = Object.entries(sampleLooks);
const highestSpirit = 5;
const spaceBetweenFighters = 120;
const nameSize = 11;

type Choice = {
  generation: DrawnGeneration;
  pose: FighterPose | "injured";
  mood: FighterMood;
  facing: Facing;
  spirit: number;
  isTired: boolean;
  isBruised: boolean;
  wasAssaulted: boolean;
};

// All the 2D fighter art in any pose, without a fight. Nothing here is simulated.
export function FighterGallery() {
  const [choice, setChoice] = useState<Choice>({
    generation: "layered",
    pose: "standing",
    mood: "normal",
    facing: "right",
    spirit: 3,
    isTired: false,
    isBruised: false,
    wasAssaulted: false,
  });
  const { generation, pose, mood, facing, spirit, isTired, isBruised, wasAssaulted } = choice;
  const galleryLooks = looks.map(([name, look]) => [name, { ...look, generation }] as const);
  const isArtReady = useFighterArt(galleryLooks.map(([, look]) => look));

  function change(changes: Partial<Choice>): void {
    setChoice({ ...choice, ...changes });
  }

  return (
    <div>
      <div className={styles.controls}>
        <select
          aria-label="Fighter art"
          value={generation}
          onChange={({ target }) => change({ generation: target.value as DrawnGeneration })}
        >
          {Object.keys(drawnSprites).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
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
        <button
          type="button"
          aria-pressed={isBruised}
          onClick={() => change({ isBruised: !isBruised })}
        >
          Bruised
        </button>
        <button
          type="button"
          aria-pressed={wasAssaulted}
          onClick={() => change({ wasAssaulted: !wasAssaulted })}
        >
          Assaulted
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
      <PosingFighters
        key={`${generation}-${pose}-${mood}`}
        choice={choice}
        isArtReady={isArtReady}
      />
      <div className={styles.faces}>
        {galleryLooks.map(([name, look]) => (
          <FighterPortrait key={name} look={look} expression={chooseTemperExpression(spirit)} />
        ))}
      </div>
    </div>
  );
}

function PosingFighters({
  choice,
  isArtReady,
}: {
  choice: Choice;
  isArtReady: (look: FighterLook) => boolean;
}) {
  const pose = choice.pose === "injured" ? "standing" : choice.pose;
  const playback = usePlayback(poseMilliseconds[pose]);
  const { milliseconds } = playback;

  return (
    <>
      <svg
        className={styles.gallery}
        viewBox={`${-spaceBetweenFighters / 2} -142 ${looks.length * spaceBetweenFighters} 167`}
        role="img"
        aria-label="All the fighters"
      >
        <FighterShadowGradient />
        {looks.map(([name, sampleLook], index) => {
          const look: FighterLook = { ...sampleLook, generation: choice.generation };
          const fighterAtTime = poseFighter(name, index, choice, pose, milliseconds);
          return (
            <Fragment key={name}>
              <DrawnFighter
                namesMissingArt
                fighterAtTime={fighterAtTime}
                look={isArtReady(look) ? look : null}
                frame={
                  choice.pose === "injured"
                    ? readMotionFrame(holdingAnInjury, milliseconds)
                    : chooseFighterFrame(fighterAtTime)
                }
              />
              <FighterName
                fighterAtTime={fighterAtTime}
                x={fighterAtTime.x}
                y={0}
                size={nameSize}
              />
            </Fragment>
          );
        })}
      </svg>
      <PlaybackControls playback={playback} label="Time in the pose" />
    </>
  );
}

function readPosedStrike(pose: FighterPose, milliseconds: number): Strike | null {
  if (pose === "punching") {
    return {
      kind: "punch",
      startsAt: 0,
      milliseconds,
      arrivesAfter: 150,
      lasts: poseMilliseconds[pose],
    };
  }
  if (pose === "kicking") {
    return {
      kind: "kick",
      startsAt: 0,
      milliseconds,
      arrivesAfter: 340,
      lasts: poseMilliseconds[pose],
    };
  }
  return null;
}

function poseFighter(
  name: string,
  index: number,
  { mood, facing, spirit, isTired, isBruised, wasAssaulted }: Choice,
  pose: FighterPose,
  milliseconds: number,
): FighterAtTime {
  return {
    fighter: {
      id: name,
      name,
      build: "ordinary",
      wasAssaulted,
      wasHurtInTraining: false,
      statuses: [],
      sweatFromTraining: 0,
      isOvertrained: false,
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
    lastHit: null,
    isBruised,
    isHurtInFight: false,
    statuses: [],
    strike: readPosedStrike(pose, milliseconds),
    distanceInPose: ((unitsPerSecond[pose] ?? 0) * milliseconds) / 1000,
    speed: unitsPerSecond[pose] ?? 0,
    isGoingBackwards: pose === "backing-away",
    facing,
    mood,
    stamina: 1,
    energy: isTired ? 0.1 : 1,
    spirit,
    x: index * spaceBetweenFighters,
    y: 0,
  };
}
