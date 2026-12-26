import { expect, it } from "vitest";
import type { FightEvent, FightRecording } from "@/shared-types/game/fight-recording";
import { fightSounds, findSoundsBetween } from "./fight-sounds";

function recordEvents(...events: [at: number, kind: FightEvent["kind"]][]): FightRecording {
  return {
    durationMilliseconds: 5000,
    fighters: [],
    events: events.map(([at, kind]) => ({ at, kind, fighterId: "seth", otherFighterId: "robert" })),
    winnerId: null,
  };
}

it("gives every blow its sound once, with a miss sounding like a dodge", () => {
  const recording = recordEvents(
    [100, "punch-landed"],
    [200, "kick-landed"],
    [300, "attack-blocked"],
    [400, "attack-dodged"],
    [500, "attack-missed"],
  );
  const { punch, criticalStrike, block, dodge } = fightSounds;
  expect(findSoundsBetween(recording, 0, 600)).toEqual([
    punch,
    criticalStrike,
    block,
    dodge,
    dodge,
  ]);
  expect(findSoundsBetween(recording, 0, 100)).toEqual([punch]);
  expect(findSoundsBetween(recording, 100, 199)).toEqual([]);
});

it("calls the fight as the countdown ends, and never again", () => {
  const recording = recordEvents();
  expect(findSoundsBetween(recording, -40, -10)).toEqual([]);
  expect(findSoundsBetween(recording, -10, 6)).toEqual([fightSounds.fight]);
  expect(findSoundsBetween(recording, 0, 20)).toEqual([]);
});
