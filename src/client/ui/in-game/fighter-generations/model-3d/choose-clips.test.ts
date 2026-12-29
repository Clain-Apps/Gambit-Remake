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
  millisecondsInMood: 5000,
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
