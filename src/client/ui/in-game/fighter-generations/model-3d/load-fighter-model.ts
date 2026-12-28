import { useEffect, useState } from "react";
import type { FighterModel } from "./fighter-model";
import "./model-files";

let loading: Promise<FighterModel> | null = null;
let loaded: FighterModel | null = null;

// The 3D code and model are only fetched once somebody needs to see them.
export function loadFighterModel(): Promise<FighterModel> {
  loading ??= import("./fighter-model")
    .then(({ createFighterModel }) => createFighterModel())
    .then((model) => (loaded = model))
    .catch((error: unknown) => {
      // Another chance next time.
      loading = null;
      throw error;
    });
  return loading;
}

export function readFighterModel(): FighterModel | null {
  return loaded;
}

// Null until it is ready, and for good on a phone that cannot draw it.
export function useFighterModel(isNeeded: boolean): FighterModel | null {
  const [model, setModel] = useState(loaded);

  useEffect(() => {
    if (!isNeeded) return;
    let isWatching = true;
    loadFighterModel().then(
      (ready) => isWatching && setModel(ready),
      () => undefined,
    );
    return () => {
      isWatching = false;
    };
  }, [isNeeded]);

  return model;
}
