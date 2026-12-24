import { describe, expect, it } from "vitest";
import { chooseCrowdPoses, stillCrowd } from "./choose-crowd-poses";

const everyMoment = Array.from({ length: 1200 }, (_, index) => index * 50);

describe("the crowd in front of the fence", () => {
  it("sits still before the fight", () => {
    expect(chooseCrowdPoses(-1, 3)).toEqual(stillCrowd);
  });

  it("does the same whenever the same moment is shown", () => {
    const forwards = everyMoment.map((moment) => chooseCrowdPoses(moment, 3));
    const backwards = everyMoment.toReversed().map((moment) => chooseCrowdPoses(moment, 3));
    expect(backwards.toReversed()).toEqual(forwards);
  });

  it("does something else in another week", () => {
    const thisWeek = everyMoment.map((moment) => chooseCrowdPoses(moment, 3));
    const nextWeek = everyMoment.map((moment) => chooseCrowdPoses(moment, 4));
    expect(nextWeek).not.toEqual(thisWeek);
  });

  it("lets all three spectators react, one at a time", () => {
    const poses = everyMoment.map((moment) => chooseCrowdPoses(moment, 3));
    expect(poses.some(({ capped }) => capped > 0)).toBe(true);
    expect(poses.some(({ bald }) => bald > 0)).toBe(true);
    expect(poses.some(({ ponytail }) => ponytail > 0)).toBe(true);
    expect(poses.every((pose) => Object.values(pose).filter(Boolean).length <= 1)).toBe(true);
  });
});
