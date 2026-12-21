// When an asset is first needed. Earlier ones are always downloaded first.
export const assetStages = ["entrance", "game-start", "in-game"] as const;
export type AssetStage = (typeof assetStages)[number];

// Anything worth having before it is shown: a picture, or later a sound, sprite sheet or video.
export type Asset = {
  // The same key is only ever downloaded once.
  key: string;
  neededFor: AssetStage;
  // Leaves the asset in the browser's cache, or rejects.
  download(): Promise<void>;
  // For art this screen will not show, such as the wide version of a scene on a phone.
  isNeededHere?(): boolean;
};

export type StageProgress = { total: number; loaded: number; failed: number };
export type PreloadProgress = Record<AssetStage, StageProgress>;

export type AssetPreloader = {
  register(asset: Asset): void;
  start(): void;
  // Gives everything that failed another chance.
  retryFailed(): void;
  readProgress(): PreloadProgress;
  subscribe(onProgress: () => void): () => void;
};

type Outcome = "waiting" | "loaded" | "failed";

// Leaves room, out of the six connections a browser opens to one server, for whatever is on screen.
const defaultMaximumDownloadsAtOnce = 4;
const defaultRetryDelaysMilliseconds = [1000, 4000];

export function createAssetPreloader({
  maximumDownloadsAtOnce = defaultMaximumDownloadsAtOnce,
  retryDelaysMilliseconds = defaultRetryDelaysMilliseconds,
} = {}): AssetPreloader {
  const assets = new Map<string, Asset>();
  const outcomes = new Map<string, Outcome>();
  const listeners = new Set<() => void>();
  let queue: Asset[] = [];
  let numberOfDownloads = 0;
  let isStarted = false;
  let progress = countProgress();

  // An asset registered late, such as one in a part of the app that is loaded later, joins the queue.
  function register(asset: Asset): void {
    if (assets.has(asset.key)) return;
    assets.set(asset.key, asset);
    if (isStarted) addToQueue([asset]);
  }

  function start(): void {
    if (isStarted) return;
    isStarted = true;
    addToQueue([...assets.values()]);
  }

  function retryFailed(): void {
    addToQueue([...assets.values()].filter(({ key }) => outcomes.get(key) === "failed"));
  }

  function addToQueue(newAssets: Asset[]): void {
    const neededAssets = newAssets.filter(({ isNeededHere }) => isNeededHere?.() ?? true);
    if (neededAssets.length === 0) return;
    for (const { key } of neededAssets) outcomes.set(key, "waiting");
    queue.push(...neededAssets);
    announceProgress();
    startDownloads();
  }

  function startDownloads(): void {
    while (numberOfDownloads < maximumDownloadsAtOnce) {
      const asset = takeNextAsset();
      if (asset === undefined) return;
      void download(asset);
    }
  }

  function takeNextAsset(): Asset | undefined {
    const nextAsset = assetStages
      .map((stage) => queue.find(({ neededFor }) => neededFor === stage))
      .find((asset) => asset !== undefined);
    queue = queue.filter((asset) => asset !== nextAsset);
    return nextAsset;
  }

  // Waiting before a retry does not hold up the other downloads.
  async function download(asset: Asset, numberOfRetries = 0): Promise<void> {
    numberOfDownloads += 1;
    const hasLoaded = await asset.download().then(
      () => true,
      () => false,
    );
    numberOfDownloads -= 1;

    const retryDelay = retryDelaysMilliseconds[numberOfRetries];
    if (hasLoaded || retryDelay === undefined) {
      outcomes.set(asset.key, hasLoaded ? "loaded" : "failed");
      announceProgress();
    } else {
      setTimeout(() => void download(asset, numberOfRetries + 1), retryDelay);
    }
    startDownloads();
  }

  function announceProgress(): void {
    progress = countProgress();
    for (const listener of listeners) listener();
  }

  function countProgress(): PreloadProgress {
    const counted: PreloadProgress = {
      entrance: { total: 0, loaded: 0, failed: 0 },
      "game-start": { total: 0, loaded: 0, failed: 0 },
      "in-game": { total: 0, loaded: 0, failed: 0 },
    };
    for (const [key, outcome] of outcomes) {
      const stage = counted[assets.get(key)!.neededFor];
      stage.total += 1;
      if (outcome !== "waiting") stage[outcome] += 1;
    }
    return counted;
  }

  function subscribe(onProgress: () => void): () => void {
    listeners.add(onProgress);
    return () => listeners.delete(onProgress);
  }

  return { register, start, retryFailed, readProgress: () => progress, subscribe };
}

// Whatever could not be downloaded counts as finished: it has a fallback, and must not hold up a game.
export function isStageFinished({ total, loaded, failed }: StageProgress): boolean {
  return total > 0 && loaded + failed === total;
}
