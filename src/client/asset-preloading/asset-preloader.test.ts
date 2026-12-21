import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createAssetPreloader, isStageFinished, type Asset } from "./asset-preloader";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function createAsset(key: string, details: Partial<Asset> = {}) {
  return { key, neededFor: "game-start" as const, download: vi.fn(async () => {}), ...details };
}

it("downloads what is needed first before the rest, a few at a time", async () => {
  const preloader = createAssetPreloader({ maximumDownloadsAtOnce: 2 });
  const started: string[] = [];
  let runningDownloads = 0;
  let mostAtOnce = 0;
  for (const neededFor of ["in-game", "game-start", "entrance"] as const) {
    for (const number of [1, 2]) {
      const key = `${neededFor}-${number}`;
      const download = async () => {
        started.push(key);
        runningDownloads += 1;
        mostAtOnce = Math.max(mostAtOnce, runningDownloads);
        await new Promise((resolve) => setTimeout(resolve, 10));
        runningDownloads -= 1;
      };
      preloader.register({ key, neededFor, download });
    }
  }
  expect(started).toEqual([]);

  preloader.start();
  await vi.runAllTimersAsync();
  expect(started).toEqual([
    "entrance-1",
    "entrance-2",
    "game-start-1",
    "game-start-2",
    "in-game-1",
    "in-game-2",
  ]);
  expect(mostAtOnce).toBe(2);
});

it("downloads nothing twice, and skips what this screen does not show", async () => {
  const preloader = createAssetPreloader();
  const fist = createAsset("fist");
  const wideScene = createAsset("wide-scene", { isNeededHere: () => false });
  preloader.register(fist);
  preloader.register(createAsset("fist"));
  preloader.register(wideScene);
  preloader.start();
  preloader.start();
  await vi.runAllTimersAsync();
  expect(fist.download).toHaveBeenCalledOnce();
  expect(wideScene.download).not.toHaveBeenCalled();
  expect(preloader.readProgress()["game-start"]).toEqual({ total: 1, loaded: 1, failed: 0 });
});

it("tries a failed download again, then carries on without it", async () => {
  const preloader = createAssetPreloader({ maximumDownloadsAtOnce: 1 });
  const downloadMissing = vi.fn().mockRejectedValue(new Error());
  const missing = createAsset("missing", { download: downloadMissing });
  const unlucky = createAsset("unlucky", {
    download: vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValue(undefined),
  });
  for (const asset of [missing, unlucky]) preloader.register(asset);
  preloader.start();
  expect(isStageFinished(preloader.readProgress()["game-start"])).toBe(false);
  await vi.runAllTimersAsync();
  expect(missing.download).toHaveBeenCalledTimes(3);
  expect(unlucky.download).toHaveBeenCalledTimes(2);
  expect(preloader.readProgress()["game-start"]).toEqual({ total: 2, loaded: 1, failed: 1 });
  expect(isStageFinished(preloader.readProgress()["game-start"])).toBe(true);

  downloadMissing.mockResolvedValue(undefined);
  preloader.retryFailed();
  await vi.runAllTimersAsync();
  expect(preloader.readProgress()["game-start"]).toEqual({ total: 2, loaded: 2, failed: 0 });
});

it("downloads an asset registered after the start", async () => {
  const preloader = createAssetPreloader();
  preloader.start();
  const lateAsset = createAsset("late");
  const handleProgress = vi.fn();
  preloader.subscribe(handleProgress);
  preloader.register(lateAsset);
  await vi.runAllTimersAsync();
  expect(lateAsset.download).toHaveBeenCalledOnce();
  expect(handleProgress).toHaveBeenCalledTimes(2);
});
