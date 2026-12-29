import { expect, it } from "vitest";
import manifest from "../../../../../../public/fighter-model/fighter-manifest.json";
import { clipSeconds } from "./choose-clips";

// A clip the model does not have leaves the fighter standing stiff, arms out.
it("only asks the 3D model for animations it has, at their real length", () => {
  for (const [name, seconds] of Object.entries(clipSeconds)) {
    expect(manifest.animations, name).toHaveProperty([name, "seconds"], seconds);
  }
});
