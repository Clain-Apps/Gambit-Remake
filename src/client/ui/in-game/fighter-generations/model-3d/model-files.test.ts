import { existsSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { modelNames, readModelVersion } from "./model-files";

// A file that is not there leaves a stick figure fighting.
it.each(modelNames)("has every file it needs to draw %s", (name) => {
  for (const address of Object.values(readModelVersion(name).files)) {
    if (address !== null) expect(existsSync(path.join("public", address))).toBe(true);
  }
});
