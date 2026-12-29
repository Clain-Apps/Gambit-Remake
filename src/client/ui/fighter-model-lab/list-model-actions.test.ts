import { expect, it } from "vitest";
import { chooseClips } from "@/client/ui/in-game/fighter-generations/model-3d/choose-clips";
import { readModelVersion } from "@/client/ui/in-game/fighter-generations/model-3d/model-files";
import { modelActions, readActionMoment } from "./list-model-actions";

function readClip(name: string, milliseconds: number) {
  const action = modelActions.find((listed) => listed.name === name)!;
  const { animations } = readModelVersion("blender-model");
  return chooseClips(readActionMoment(action, milliseconds), animations).at(-1)!;
}

it("plays something continuous for 3 seconds, stands still for 2, then starts again", () => {
  expect(readClip("Walking", 1000).name).toBe("walk");
  expect(readClip("Walking", 3500)).toEqual(readClip("Walking", 4900));
  expect(readClip("Walking", 3500).name).toBe("guard");
  expect(readClip("Walking", 6000).name).toBe("walk");
});

it("plays something that happens once, then holds how it ended", () => {
  expect(readClip("Knocked out", 700).name).toBe("knocked-out");
  expect(readClip("Knocked out", 1900)).toEqual(readClip("Knocked out", 3700));
  expect(readClip("Knocked out", 1500).name).toBe("knocked-out");
});

it("shows a punch going out after its wind-up", () => {
  expect(readClip("Punch", 70).name).toBe("punch");
  expect(readClip("Punch", 280).seconds).toBeCloseTo(0.28);
});
