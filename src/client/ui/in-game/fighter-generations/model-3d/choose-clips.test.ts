import { expect, it } from "vitest";
import {
  chooseClips,
  chooseTurnToCamera,
  clipNames,
  standInClips,
  type ShownMoment,
} from "./choose-clips";
import { modelNames, readModelVersion } from "./model-files";

// A clip a model does not have leaves the fighter standing stiff, arms out.
it.each(modelNames)("only asks %s for animations it has", (name) => {
  const animations: Record<string, unknown> = readModelVersion(name).animations;
  const standIns: Record<string, string> = standInClips;
  for (const clipName of clipNames) {
    const shown = clipName in animations ? clipName : (standIns[clipName] ?? clipName);
    expect(animations).toHaveProperty([shown, "seconds"]);
  }
});

const injuredWalking: ShownMoment = {
  pose: "walking",
  previousPose: "walking",
  mood: "normal",
  strike: null,
  stamina: 100,
  energy: 100,
  distanceInPose: 10,
  millisecondsInPose: 500,
  poseMilliseconds: 1000,
  fighter: { wasAssaulted: true, wasHurtInTraining: false, isOvertrained: false },
  isHurtInFight: false,
};

it("has an injured fighter limp as they walk", () => {
  const [clip] = chooseClips(injuredWalking, readModelVersion("jessy").animations);

  expect(clip.name).toBe("hurt-walk");
});

it("has a retired model, made without the limp, walk as usual", () => {
  const [clip] = chooseClips(injuredWalking, readModelVersion("blender-model-1").animations);

  expect(clip.name).toBe("walk");
});

const longAfterWinning: ShownMoment = {
  ...injuredWalking,
  pose: "victorious",
  millisecondsInPose: 60000,
};

it("keeps a winner celebrating instead of freezing them", () => {
  const animations = readModelVersion("jessy").animations;
  const [clip] = chooseClips(longAfterWinning, animations);

  expect(clip.seconds).toBeGreaterThan(1.4);
  expect(clip.seconds).toBeLessThan(animations.victory.seconds);
});

it("turns only a winner to face the camera", () => {
  expect(chooseTurnToCamera(longAfterWinning)).toBe(1);
  expect(chooseTurnToCamera(injuredWalking)).toBe(0);
});

it("holds a retired model's shorter celebration on its last frame", () => {
  const animations = readModelVersion("blender-model-1").animations;
  const [clip] = chooseClips(longAfterWinning, animations);

  expect(clip.seconds).toBe(animations.victory.seconds);
});

it("acts nothing out as a rampage takes hold", () => {
  const animations = readModelVersion("jessy").animations;
  const roaring: ShownMoment = {
    ...injuredWalking,
    pose: "roaring",
    previousPose: "roaring",
    mood: "rampaging",
  };

  expect(chooseClips(roaring, animations).at(-1)?.name).toBe("guard");
});
