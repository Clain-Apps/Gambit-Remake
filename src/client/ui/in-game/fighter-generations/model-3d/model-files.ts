import { gambitAssets } from "@/client/asset-preloading/gambit-assets";
import {
  blenderFighters,
  type BlenderFighter,
  type FighterGeneration,
  type FighterLook,
} from "@/shared-types/game/fighter-look";
import type { ClipLengths } from "./choose-clips";
import { readModelPhysique } from "./model-physique";
import version1Manifest from "../../../../../../public/fighter-model/version-1/fighter-manifest.json";
import version2Manifest from "../../../../../../public/fighter-model/version-2/fighter-manifest.json";
import version3Manifest from "../../../../../../public/fighter-model/version-3/fighter-manifest.json";
import latestManifest from "../../../../../../public/fighter-model/fighter-manifest.json";

// Every 3D model there is. The latest are a model each: the fighters saved in the Blender file share the
// animations in public/fighter-model, and Blaze has a skeleton of their own. A retired version is one model,
// with its own copy of everything in a folder beside them. All are made by scripts/blender-fighter.
const retiredVersions = {
  "blender-model-1": describeRetired("/fighter-model/version-1", version1Manifest),
  "blender-model-2": describeRetired("/fighter-model/version-2", version2Manifest),
  "blender-model-3": describeRetired("/fighter-model/version-3", version3Manifest),
} satisfies Partial<Record<FighterGeneration, unknown>>;

type RetiredModel = keyof typeof retiredVersions;

// Blaze's animations are in their own model, posed for their skeleton and as long as everybody else's, and
// their marks are painted for their own skin picture.
const blaze = {
  files: {
    model: "/fighter-model/fighters/blaze.glb",
    movements: null,
    ...describeSkinFiles("/fighter-model/blaze"),
  },
  animations: latestManifest.animations,
};
export type ModelName = RetiredModel | BlenderFighter;
export type ModelGeneration = RetiredModel | "blender-model";

export const modelNames: ModelName[] = [
  ...blenderFighters,
  ...(Object.keys(retiredVersions) as RetiredModel[]),
];

export function isModelGeneration(generation: FighterGeneration): generation is ModelGeneration {
  return generation === "blender-model" || generation in retiredVersions;
}

// Which Blender fighter's model draws them. Anybody of fitness 5 and strength 1 or 3, in the models' three
// steps, has Blaze's body and skeleton, whoever they are.
export function readBlenderCharacter({
  character,
  body,
}: Pick<FighterLook, "character" | "body">): BlenderFighter {
  const { strength, fitness } = readModelPhysique(body);
  return strength !== 5 && fitness === 5 ? "blaze" : character;
}

// The model that draws this fighter, or nothing for one drawn in 2D.
export function readModelName(
  look: Pick<FighterLook, "generation" | "character" | "body">,
): ModelName | null {
  const { generation } = look;
  if (!isModelGeneration(generation)) return null;
  return generation === "blender-model" ? readBlenderCharacter(look) : generation;
}

export function readModelVersion(name: ModelName) {
  if (isRetired(name)) return retiredVersions[name];
  if (name === "blaze") return blaze;
  return {
    files: {
      model: `/fighter-model/fighters/${name}.glb`,
      movements: "/fighter-model/fighter.glb",
      ...describeSkinFiles("/fighter-model"),
    },
    // How long each of its animations is.
    animations: latestManifest.animations,
  };
}

function isRetired(name: ModelName): name is RetiredModel {
  return name in retiredVersions;
}

function describeRetired(folder: string, manifest: { animations: ClipLengths }) {
  return {
    files: {
      model: `${folder}/fighter.glb`,
      // Its animations are in the model itself.
      movements: null,
      ...describeSkinFiles(folder),
    },
    animations: manifest.animations,
  };
}

function describeSkinFiles(folder: string) {
  return {
    softNormal: `${folder}/skin-normal-soft.webp`,
    bruises: `${folder}/skin-bruises.webp`,
    assault: `${folder}/skin-assault.webp`,
    sweat: `${folder}/skin-sweat.webp`,
  };
}

// Only what every latest fighter shares. Which fighters a game has is not known here, so each model is
// fetched when somebody first needs to see it.
const { movements, softNormal, bruises, assault, sweat } = readModelVersion(
  blenderFighters[0],
).files;
for (const address of [movements, softNormal, bruises, assault, sweat]) {
  if (address === null) continue;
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
