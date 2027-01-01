import { useEffect, useState } from "react";
import { readMillisecondsSince } from "@/client/server-communications/server-clock";

export type SharedPlayback = {
  // Null for something only this screen plays, before the server's clock is known.
  startedAtServerTime: number | null;
  millisecondsSinceStart: number;
  isPaused: boolean;
};

// Milliseconds since something everybody watches started, for this moment on this screen. It is timed
// by the server's clock, so every screen is at the same moment. Until that has been measured, it counts
// from when the server's message arrived.
export function useSharedClock(playback: SharedPlayback): number {
  const [milliseconds, setMilliseconds] = useState(
    () => readElapsed(playback.startedAtServerTime) ?? playback.millisecondsSinceStart,
  );

  useEffect(() => {
    if (playback.isPaused) return;
    const startedAt = performance.now() - playback.millisecondsSinceStart;
    function showNextFrame(): void {
      setMilliseconds(readElapsed(playback.startedAtServerTime) ?? performance.now() - startedAt);
      frame = requestAnimationFrame(showNextFrame);
    }

    let frame = requestAnimationFrame(showNextFrame);
    return () => cancelAnimationFrame(frame);
  }, [playback]);

  return playback.isPaused ? playback.millisecondsSinceStart : milliseconds;
}

function readElapsed(startedAtServerTime: number | null): number | null {
  return startedAtServerTime === null ? null : readMillisecondsSince(startedAtServerTime);
}
