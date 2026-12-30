import { useEffect, useState } from "react";
import type { FighterModel } from "./fighter-model";
import { modelNames, readModelVersion, type ModelName } from "./model-files";

export type FighterModels = Partial<Record<ModelName, FighterModel>>;

const loading = new Map<ModelName, Promise<FighterModel>>();
const loaded: FighterModels = {};

// The 3D code and models are only fetched once somebody needs to see them.
export function loadFighterModel(name: ModelName): Promise<FighterModel> {
  let model = loading.get(name);
  if (model === undefined) {
    model = import("./fighter-model")
      .then(({ createFighterModel }) => createFighterModel(readModelVersion(name).files))
      .then((ready) => (loaded[name] = ready))
      .catch((error: unknown) => {
        // Another chance next time.
        loading.delete(name);
        throw error;
      });
    loading.set(name, model);
  }
  return model;
}

export function readFighterModel(name: ModelName): FighterModel | null {
  return loaded[name] ?? null;
}

// Each is missing until it is ready, and for good on a phone that cannot draw it.
export function useFighterModels(needed: ModelName[]): FighterModels {
  const [models, setModels] = useState<FighterModels>({ ...loaded });
  // The same text for the same versions, so that the effect only runs when they change.
  const wanted = modelNames.filter((name) => needed.includes(name)).join(" ");

  useEffect(() => {
    let isWatching = true;
    for (const name of modelNames) {
      if (!wanted.split(" ").includes(name)) continue;
      loadFighterModel(name).then(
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
