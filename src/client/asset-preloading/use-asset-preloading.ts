import { useEffect, useSyncExternalStore } from "react";
import type { PreloadProgress } from "./asset-preloader";
import { gambitAssets } from "./gambit-assets";

// Starts downloading as soon as the app opens, and tries again whatever failed once a lost connection
// is back.
export function useAssetPreloading(): void {
  useEffect(() => {
    gambitAssets.start();
    window.addEventListener("online", gambitAssets.retryFailed);
    return () => window.removeEventListener("online", gambitAssets.retryFailed);
  }, []);
}

export function usePreloadProgress(): PreloadProgress {
  const { subscribe, readProgress } = gambitAssets;
  return useSyncExternalStore(subscribe, readProgress, readProgress);
}
