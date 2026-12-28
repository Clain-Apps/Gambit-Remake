import { useEffect, useState } from "react";
import { readMillisecondsSince } from "@/client/server-communications/server-clock";
import type { FightPlayback } from "@/shared-types/game/player-game-view";

// Milliseconds since the fight started, for this moment on this screen. It is timed by the server's
// clock, so every screen is at the same moment. Until that has been measured, it counts from when the
// server's message arrived.
export function useFightClock(playback: FightPlayback): number {
  const [milliseconds, setMilliseconds] = useState(
    () => readMillisecondsSince(playback.startedAtServerTime) ?? playback.millisecondsSinceStart,
  );

  useEffect(() => {
    if (playback.isPaused) return;
    const startedAt = performance.now() - playback.millisecondsSinceStart;
    function showNextFrame(): void {
      setMilliseconds(
        readMillisecondsSince(playback.startedAtServerTime) ?? performance.now() - startedAt,
      );
      frame = requestAnimationFrame(showNextFrame);
    }

    let frame = requestAnimationFrame(showNextFrame);
    return () => cancelAnimationFrame(frame);
  }, [playback]);

  return playback.isPaused ? playback.millisecondsSinceStart : milliseconds;
}
