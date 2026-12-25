import type { FightRecording } from "@/shared-types/game/fight-recording";
import { readFightersAt, type FighterAtTime } from "./read-fight-at";
import type { VenueName } from "./venues/fight-venues";
import { venueSize } from "./venues/painted-pixels";
import { measureScaleOnFloor, placeOnPaintedFloor } from "./venues/place-on-painted-floor";

// Where the camera points: at everybody still standing, close enough to make out on a phone. The
// height is measured upwards from the bottom of the venue's picture.
export type CameraView = { centreX: number; centreY: number; width: number; height: number };

export const cameraProportion = 5 / 4;

const narrowestView = 330;
const widestView = venueSize.width;
const roomBeside = 170;
const roomAboveAndBelow = 190;
const middleOfBody = 54;

const secondsAveraged = 1.4;
const sampleCount = 7;

// The scale is how large they look from where the camera is: smaller the farther away they stand.
export type FighterInVenue = FighterAtTime & { scale: number };

// Everybody at one moment, standing on the painted floor instead of in the bare arena.
export function readFightersInVenue(
  recording: FightRecording,
  milliseconds: number,
  venue: VenueName,
): FighterInVenue[] {
  return readFightersAt(recording, milliseconds).map((fighterAtTime) => {
    const { x, y } = placeOnPaintedFloor(venue, fighterAtTime);
    return { ...fighterAtTime, x, y, scale: measureScaleOnFloor(venue, y) };
  });
}

// The average of the last moments, which moves smoothly without having to remember anything.
export function followFight(
  recording: FightRecording,
  milliseconds: number,
  venue: VenueName,
): CameraView {
  const views = Array.from({ length: sampleCount }, (_, index) =>
    frameFighters(recording, milliseconds - (index / sampleCount) * secondsAveraged * 1000, venue),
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

function frameFighters(
  recording: FightRecording,
  milliseconds: number,
  venue: VenueName,
): CameraView {
  const fighters = readFightersInVenue(recording, Math.max(0, milliseconds), venue);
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
  const height = width / cameraProportion;
  return {
    centreX: keepInsidePicture(across.middle, width, venueSize.width),
    centreY: keepInsidePicture(upwards.middle + middleOfBody, height, venueSize.height),
    width,
    height,
  };
}

// Stops the camera from looking past the end of the picture. A view larger than the picture shows the
// middle of it.
function keepInsidePicture(centre: number, viewSize: number, pictureSize: number): number {
  if (viewSize >= pictureSize) return pictureSize / 2;
  return Math.min(pictureSize - viewSize / 2, Math.max(viewSize / 2, centre));
}

function readRange(values: number[]): { middle: number; size: number } {
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  return { middle: (lowest + highest) / 2, size: highest - lowest };
}
