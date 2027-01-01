import { beforeEach, expect, it, vi } from "vitest";

beforeEach(() => {
  const remembered = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => remembered.get(key) ?? null,
    setItem: (key: string, value: string) => remembered.set(key, value),
  });
});

// As after opening the app again.
async function openSoundVolume() {
  vi.resetModules();
  return import("./sound-volume");
}

it("plays at full volume until the player chooses, and remembers the choice", async () => {
  const firstVisit = await openSoundVolume();
  expect(firstVisit.readVolume()).toBe(1);
  firstVisit.setVolume(0.3);
  expect((await openSoundVolume()).readVolume()).toBe(0.3);
});

it("comes back as loud as it was after muting", async () => {
  const { muteOrUnmute, readVolume, setVolume } = await openSoundVolume();
  setVolume(0.3);
  muteOrUnmute();
  expect(readVolume()).toBe(0);
  muteOrUnmute();
  expect(readVolume()).toBe(0.3);
});

it("is silent while a game display plays the sounds, unless the player unmutes", async () => {
  const { leaveSoundToGameDisplay, muteOrUnmute, readVolume, setVolume } = await openSoundVolume();
  setVolume(0.3);
  leaveSoundToGameDisplay(true);
  expect(readVolume()).toBe(0);
  muteOrUnmute();
  expect(readVolume()).toBe(0.3);
});
