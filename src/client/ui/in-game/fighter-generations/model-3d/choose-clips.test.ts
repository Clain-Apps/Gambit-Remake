import { expect, it } from "vitest";
import { clipNames } from "./choose-clips";
import { modelGenerations, readModelVersion } from "./model-files";

// A clip a model does not have leaves the fighter standing stiff, arms out.
it.each(modelGenerations)("only asks %s for animations it has", (generation) => {
  const { animations } = readModelVersion(generation);
  for (const name of clipNames) expect(animations).toHaveProperty([name, "seconds"]);
});
