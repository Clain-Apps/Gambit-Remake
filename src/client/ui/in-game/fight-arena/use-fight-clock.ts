import { useEffect, useState } from "react";
import type { FightPlayback } from "@/shared-types/game/player-game-view";

// Milliseconds since the fight started, for this moment on this screen. It counts from when the
// server's message arrived, so it does not matter what time the phone thinks it is.
export function useFightClock(playback: FightPlayback): number {
  const [milliseconds, setMilliseconds] = useState(playback.millisecondsSinceStart);

  useEffect(() => {
    if (playback.isPaused) return;
    const startedAt = performance.now() - playback.millisecondsSinceStart;
    function showNextFrame(): void {
      setMilliseconds(performance.now() - startedAt);
      frame = requestAnimationFrame(showNextFrame);
    }

    let frame = requestAnimationFrame(showNextFrame);
    return () => cancelAnimationFrame(frame);
  }, [playback]);

  return playback.isPaused ? playback.millisecondsSinceStart : milliseconds;
}
