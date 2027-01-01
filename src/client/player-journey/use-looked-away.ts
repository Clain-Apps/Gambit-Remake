import { useEffect } from "react";

// Shorter than this is only a glance at a message.
const shortestSeconds = 5;

// Reports for how many seconds somebody left the game, once they are back.
export function useLookedAway(onReturn: (seconds: number) => void): void {
  useEffect(() => {
    let leftAt: number | null = null;
    function notice(): void {
      if (document.hidden) {
        leftAt = Date.now();
        return;
      }
      const seconds = leftAt === null ? 0 : Math.round((Date.now() - leftAt) / 1000);
      leftAt = null;
      if (seconds >= shortestSeconds) onReturn(seconds);
    }
    document.addEventListener("visibilitychange", notice);
    return () => document.removeEventListener("visibilitychange", notice);
  }, [onReturn]);
}
