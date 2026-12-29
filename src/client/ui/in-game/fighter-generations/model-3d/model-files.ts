import { gambitAssets } from "@/client/asset-preloading/gambit-assets";
import type { FighterGeneration } from "@/shared-types/game/fighter-look";
import type { ClipLengths } from "./choose-clips";
import version1Manifest from "../../../../../../public/fighter-model/version-1/fighter-manifest.json";
import version2Manifest from "../../../../../../public/fighter-model/version-2/fighter-manifest.json";
import latestManifest from "../../../../../../public/fighter-model/fighter-manifest.json";

// Every version of the 3D fighter. The latest is in public/fighter-model, made by
// scripts/blender-fighter; a retired one keeps its own copy of everything in a folder beside it.
const versions = {
  "blender-model-1": describeVersion("/fighter-model/version-1", version1Manifest),
  "blender-model-2": describeVersion("/fighter-model/version-2", version2Manifest),
  "blender-model": describeVersion("/fighter-model", latestManifest),
} satisfies Partial<Record<FighterGeneration, unknown>>;

export type ModelGeneration = keyof typeof versions;

export const modelGenerations = Object.keys(versions) as ModelGeneration[];

export function isModelGeneration(generation: FighterGeneration): generation is ModelGeneration {
  return generation in versions;
}

export function readModelVersion(generation: ModelGeneration) {
  return versions[generation];
}

function describeVersion(folder: string, manifest: { animations: ClipLengths }) {
  return {
    files: {
      model: `${folder}/fighter.glb`,
      softNormal: `${folder}/skin-normal-soft.webp`,
      bruises: `${folder}/skin-bruises.webp`,
      assault: `${folder}/skin-assault.webp`,
      sweat: `${folder}/skin-sweat.webp`,
    },
    // How long each of its animations is.
    animations: manifest.animations,
  };
}

for (const { files } of Object.values(versions)) {
  for (const address of Object.values(files)) {
    gambitAssets.register({
      key: address,
      neededFor: "in-game",
      // Leaves it in the browser's cache.
      async download() {
        const response = await fetch(address);
        if (!response.ok) throw new Error(`Missing: ${address}`);
        await response.blob();
      },
    });
  }
}
