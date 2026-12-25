import { readIsGameDisplay } from "@/client/server-communications/remembered-display";

// Whether somebody is playing in this window right now, rather than in another tab, window or app. A
// screen the whole room watches is never clicked on, so there it is enough that it can be seen.
export function isGameInFocus(): boolean {
  return !document.hidden && (document.hasFocus() || readIsGameDisplay());
}

// Returns how to stop listening.
export function listenForGameFocus(onChange: () => void): () => void {
  document.addEventListener("visibilitychange", onChange);
  window.addEventListener("focus", onChange);
  window.addEventListener("blur", onChange);
  return () => {
    document.removeEventListener("visibilitychange", onChange);
    window.removeEventListener("focus", onChange);
    window.removeEventListener("blur", onChange);
  };
}
