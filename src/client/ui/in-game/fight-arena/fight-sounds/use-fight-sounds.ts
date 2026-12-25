import { useEffect, useRef } from "react";
import { playSound, prepareSound } from "@/client/ui/play-sound";
import type { FightRecording } from "@/shared-types/game/fight-recording";
import { fightSounds, findSoundsBetween } from "./fight-sounds";

// After a longer gap, such as a hidden page, the blows in between are left out instead of all heard at once.
const longestGapMilliseconds = 400;

// The server corrects the clock by a little now and then. Going back further is somebody winding back.
const smallCorrectionMilliseconds = 1000;

// Plays every blow as the shown time passes it.
export function useFightSounds(
  recording: FightRecording,
  milliseconds: number,
  isSoundOn: boolean,
): void {
  const heardUpTo = useRef(milliseconds);

  useEffect(() => {
    for (const sound of Object.values(fightSounds)) void prepareSound(sound);
  }, []);

  useEffect(() => {
    const previous = heardUpTo.current;
    if (milliseconds <= previous) {
      // After a correction, what was heard already is not heard twice.
      if (previous - milliseconds > smallCorrectionMilliseconds) heardUpTo.current = milliseconds;
      return;
    }
    heardUpTo.current = milliseconds;
    if (!isSoundOn || milliseconds - previous > longestGapMilliseconds) return;
    for (const sound of findSoundsBetween(recording, previous, milliseconds)) playSound(sound);
  }, [recording, milliseconds, isSoundOn]);
}
