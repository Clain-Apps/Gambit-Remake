import { registerSound } from "@/client/asset-preloading/game-sound";
import type { FightEvent, FightRecording } from "@/shared-types/game/fight-recording";

export type FightSound = { address: string; volume: number };

// The original game's sounds, as loud as they were in it.
export const fightSounds = {
  fight: {
    address: registerSound(new URL("./sounds/fight.mp3", import.meta.url).href),
    volume: 0.5,
  },
  punch: {
    address: registerSound(new URL("./sounds/punch.mp3", import.meta.url).href),
    volume: 0.6,
  },
  criticalStrike: {
    address: registerSound(new URL("./sounds/critical-strike.mp3", import.meta.url).href),
    volume: 0.5,
  },
  block: { address: registerSound(new URL("./sounds/block.mp3", import.meta.url).href), volume: 1 },
  dodge: { address: registerSound(new URL("./sounds/dodge.mp3", import.meta.url).href), volume: 1 },
} satisfies Record<string, FightSound>;

const soundsOfEvents: Partial<Record<FightEvent["kind"], FightSound>> = {
  "punch-landed": fightSounds.punch,
  "kick-landed": fightSounds.criticalStrike,
  "attack-blocked": fightSounds.block,
  "attack-dodged": fightSounds.dodge,
};

// Everything heard after one time and up to another. The fight itself starts at zero, with the call.
export function findSoundsBetween(
  { events }: FightRecording,
  after: number,
  upTo: number,
): FightSound[] {
  const sounds = events
    .filter(({ at }) => at > after && at <= upTo)
    .flatMap(({ kind }) => soundsOfEvents[kind] ?? []);
  return after < 0 && upTo >= 0 ? [fightSounds.fight, ...sounds] : sounds;
}
