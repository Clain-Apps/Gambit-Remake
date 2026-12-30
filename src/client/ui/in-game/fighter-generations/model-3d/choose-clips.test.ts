import { expect, it } from "vitest";
import { chooseClips, clipNames, standInClips, type ShownMoment } from "./choose-clips";
import { modelGenerations, readModelVersion } from "./model-files";

// A clip a model does not have leaves the fighter standing stiff, arms out.
it.each(modelGenerations)("only asks %s for animations it has", (generation) => {
  const animations: Record<string, unknown> = readModelVersion(generation).animations;
  const standIns: Record<string, string> = standInClips;
  for (const name of clipNames) {
    const shown = name in animations ? name : (standIns[name] ?? name);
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
};

it("has an injured fighter limp as they walk", () => {
  const [clip] = chooseClips(injuredWalking, readModelVersion("blender-model").animations);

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
  const animations = readModelVersion("blender-model").animations;
  const [clip] = chooseClips(longAfterWinning, animations);

  expect(clip.seconds).toBeGreaterThan(1.4);
  expect(clip.seconds).toBeLessThan(animations.victory.seconds);
});

it("holds a retired model's shorter celebration on its last frame", () => {
  const animations = readModelVersion("blender-model-1").animations;
  const [clip] = chooseClips(longAfterWinning, animations);

  expect(clip.seconds).toBe(animations.victory.seconds);
});

it("roars only when the fight says the fighter is roaring", () => {
  const animations = readModelVersion("blender-model").animations;
  const rampaging: ShownMoment = { ...injuredWalking, pose: "standing", mood: "rampaging" };

  expect(chooseClips(rampaging, animations).at(-1)?.name).not.toBe("rampage-roar");
  const roaring: ShownMoment = { ...rampaging, pose: "roaring", previousPose: "roaring" };
  expect(chooseClips(roaring, animations).at(-1)?.name).toBe("rampage-roar");
});
