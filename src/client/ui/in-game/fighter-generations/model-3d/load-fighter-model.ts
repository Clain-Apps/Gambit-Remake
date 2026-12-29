import { useEffect, useState } from "react";
import type { FighterModel } from "./fighter-model";
import { modelGenerations, readModelVersion, type ModelGeneration } from "./model-files";

export type FighterModels = Partial<Record<ModelGeneration, FighterModel>>;

const loading = new Map<ModelGeneration, Promise<FighterModel>>();
const loaded: FighterModels = {};

// The 3D code and models are only fetched once somebody needs to see them.
export function loadFighterModel(generation: ModelGeneration): Promise<FighterModel> {
  let model = loading.get(generation);
  if (model === undefined) {
    model = import("./fighter-model")
      .then(({ createFighterModel }) => createFighterModel(readModelVersion(generation).files))
      .then((ready) => (loaded[generation] = ready))
      .catch((error: unknown) => {
        // Another chance next time.
        loading.delete(generation);
        throw error;
      });
    loading.set(generation, model);
  }
  return model;
}

export function readFighterModel(generation: ModelGeneration): FighterModel | null {
  return loaded[generation] ?? null;
}

// Each is missing until it is ready, and for good on a phone that cannot draw it.
export function useFighterModels(needed: ModelGeneration[]): FighterModels {
  const [models, setModels] = useState<FighterModels>({ ...loaded });
  // The same text for the same versions, so that the effect only runs when they change.
  const wanted = modelGenerations.filter((generation) => needed.includes(generation)).join(" ");

  useEffect(() => {
    let isWatching = true;
    for (const generation of modelGenerations) {
      if (!wanted.split(" ").includes(generation)) continue;
      loadFighterModel(generation).then(
        () => isWatching && setModels({ ...loaded }),
        () => undefined,
      );
    }
    return () => {
      isWatching = false;
    };
  }, [wanted]);

  return models;
}
