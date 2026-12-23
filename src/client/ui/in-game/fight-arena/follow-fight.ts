import type { FightRecording } from "@/shared-types/game/fight-recording";
import { readFightersAt } from "./read-fight-at";

// Where the camera points: at everybody still standing, close enough to make out on a phone. The
// height is measured upwards, as in the arena.
export type CameraView = { centreX: number; centreY: number; width: number; height: number };

export const cameraProportion = 5 / 4;

const narrowestView = 330;
const widestView = 860;
const roomBeside = 170;
const roomAboveAndBelow = 190;
const middleOfBody = 42;

const secondsAveraged = 1.4;
const sampleCount = 7;

// The average of the last moments, which moves smoothly without having to remember anything.
export function followFight(recording: FightRecording, milliseconds: number): CameraView {
  const views = Array.from({ length: sampleCount }, (_, index) =>
    frameFighters(recording, milliseconds - (index / sampleCount) * secondsAveraged * 1000),
  );
  function average(readValue: (view: CameraView) => number): number {
    return views.reduce((total, view) => total + readValue(view), 0) / views.length;
  }
  return {
    centreX: average(({ centreX }) => centreX),
    centreY: average(({ centreY }) => centreY),
    width: average(({ width }) => width),
    height: average(({ height }) => height),
  };
}

function frameFighters(recording: FightRecording, milliseconds: number): CameraView {
  const fighters = readFightersAt(recording, Math.max(0, milliseconds));
  const standing = fighters.filter(({ pose }) => pose !== "knocked-out");
  const framed = standing.length > 0 ? standing : fighters;
  const across = readRange(framed.map(({ x }) => x));
  const upwards = readRange(framed.map(({ y }) => y));
  const width = Math.min(
    widestView,
    Math.max(
      narrowestView,
      across.size + roomBeside,
      (upwards.size + roomAboveAndBelow) * cameraProportion,
    ),
  );
  return {
    centreX: across.middle,
    centreY: upwards.middle + middleOfBody,
    width,
    height: width / cameraProportion,
  };
}

function readRange(values: number[]): { middle: number; size: number } {
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  return { middle: (lowest + highest) / 2, size: highest - lowest };
}
