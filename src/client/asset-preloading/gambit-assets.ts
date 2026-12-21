import { createAssetPreloader } from "./asset-preloader";

// The one list of everything Gambit downloads ahead of time. Each screen registers its own art beside
// itself, and the root of the interface starts the downloads.
export const gambitAssets = createAssetPreloader();
