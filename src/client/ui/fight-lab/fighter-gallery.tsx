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
import { useFighterArt } from "@/client/ui/in-game/fighter-art/use-fighter-art";
import type { Facing, FighterMood, FighterPose } from "@/shared-types/game/fight-recording";
import { fighterPortraits, type FighterPortrait } from "@/shared-types/game/portrait";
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
  "off-balance": 720,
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
const spaceBetweenFighters = 120;
const nameSize = 11;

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
  const readyPortraits = useFighterArt([...fighterPortraits]);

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
      <PosingFighters key={`${pose}-${mood}`} choice={choice} readyPortraits={readyPortraits} />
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
  readyPortraits,
}: {
  choice: Choice;
  readyPortraits: ReadonlySet<FighterPortrait>;
}) {
  const pose = choice.pose === "injured" ? "standing" : choice.pose;
  const playback = usePlayback(poseMilliseconds[pose]);
  const { milliseconds } = playback;

  return (
    <>
      <svg
        className={styles.gallery}
        viewBox={`${-spaceBetweenFighters / 2} -125 ${fighterPortraits.length * spaceBetweenFighters} 150`}
        role="img"
        aria-label="All the fighters"
      >
        <FighterShadowGradient />
        {fighterPortraits.map((portrait, index) => {
          const fighterAtTime = poseFighter(portrait, index, choice, pose, milliseconds);
          return (
            <Fragment key={portrait}>
              <FighterFigure
                fighterAtTime={fighterAtTime}
                portrait={readyPortraits.has(portrait) ? portrait : null}
                frame={
                  choice.pose === "injured"
                    ? readMotionFrame(holdingAnInjury, milliseconds)
                    : chooseFighterFrame(fighterAtTime, portrait)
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

function poseFighter(
  portrait: FighterPortrait,
  index: number,
  { mood, facing, spirit, isTired }: Choice,
  pose: FighterPose,
  milliseconds: number,
): FighterAtTime {
  return {
    fighter: {
      id: portrait,
      name: portrait.replace("fighter-", ""),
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
    // Every attack arrives, and every blow lands, as the pose starts.
    millisecondsSinceAttack: milliseconds,
    millisecondsSinceHit: milliseconds,
    struckId: null,
    distanceInPose: ((unitsPerSecond[pose] ?? 0) * milliseconds) / 1000,
    facing,
    mood,
    stamina: 1,
    energy: isTired ? 0.1 : 1,
    spirit,
    x: index * spaceBetweenFighters,
    y: 0,
  };
}
