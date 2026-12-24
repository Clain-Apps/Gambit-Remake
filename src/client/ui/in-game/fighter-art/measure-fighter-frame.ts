import type { OneBodyPortrait } from "@/shared-types/game/portrait";
import ashFrameSizes from "./fighter-ash/frame-sizes.json";
import { measureFrame, type FighterFrame, type FrameSize } from "./fighter-frames";
import { readFrameSize } from "./fighter-pictures";

// Men whose frames were all painted at one scale come with their exact sizes. The others were painted
// in groups, which measureFrame evens out.
const exactFrameSizes: Partial<Record<OneBodyPortrait, Record<FighterFrame, FrameSize>>> = {
  "fighter-ash": ashFrameSizes,
};

// How big to draw a frame of this man and where, in shares of his standing height.
export function measureFighterFrame(portrait: OneBodyPortrait, frame: FighterFrame): FrameSize {
  return (
    exactFrameSizes[portrait]?.[frame] ??
    measureFrame(frame, (name) => readFrameSize(portrait, name))
  );
}
