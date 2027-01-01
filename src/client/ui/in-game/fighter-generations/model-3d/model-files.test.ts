import { existsSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { modelNames, readModelName, readModelVersion } from "./model-files";

// A file that is not there leaves a stick figure fighting.
it.each(modelNames)("has every file it needs to draw %s", (name) => {
  for (const address of Object.values(readModelVersion(name).files)) {
    if (address !== null) expect(existsSync(path.join("public", address))).toBe(true);
  }
});

it.each([
  ["strength-1-fitness-5", "blaze"],
  ["strength-2-fitness-5", "blaze"],
  ["strength-3-fitness-5", "blaze"],
  ["strength-4-fitness-5", "blaze"],
  ["strength-1-fitness-4", "steve"],
  ["strength-3-fitness-4", "steve"],
  ["strength-5-fitness-5", "steve"],
] as const)("draws Steve in %s with the model of %s", (body, model) => {
  expect(readModelName({ generation: "blender-model", character: "steve", body })).toBe(model);
});
