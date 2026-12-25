import { useEffect, useRef } from "react";
import { registerSound } from "@/client/asset-preloading/game-sound";
import { playSound, prepareSound, type GameSound } from "@/client/ui/play-sound";

// The original game's ticking clock, as loud as it was in it.
const outOfTimeSound: GameSound = {
  address: registerSound(new URL("./out-of-time.mp3", import.meta.url).href),
  volume: 0.4,
};

const warningSeconds = 10;

// Ticks once when the manager options are nearly over, and stops when they are.
export function useOutOfTimeSound(secondsRemaining: number, isSoundOn: boolean): void {
  const previousSeconds = useRef(secondsRemaining);
  const stopTicking = useRef<() => void>(undefined);

  useEffect(() => {
    void prepareSound(outOfTimeSound);
    return () => stopTicking.current?.();
  }, []);

  useEffect(() => {
    const hasJustRunLow = isRunningLow(secondsRemaining) && !isRunningLow(previousSeconds.current);
    previousSeconds.current = secondsRemaining;
    if (hasJustRunLow && isSoundOn) stopTicking.current = playSound(outOfTimeSound);
  }, [secondsRemaining, isSoundOn]);
}

function isRunningLow(secondsRemaining: number): boolean {
  return secondsRemaining <= warningSeconds;
}
