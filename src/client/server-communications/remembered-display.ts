import type { GameDisplayIdentity } from "@/shared-types/communications/client-identity";

const isDisplayStorageKey = "gambit-is-game-display";
const watchedGameStorageKey = "gambit-watched-game";

const listeners = new Set<() => void>();

// Whether this tab is a game display. It lasts through a refresh, and belongs to the tab, so that
// somebody can play in another tab of the same browser.
export function readIsGameDisplay(): boolean {
  return sessionStorage.getItem(isDisplayStorageKey) !== null;
}

export function subscribeToIsGameDisplay(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function becomeGameDisplay(): void {
  rememberWatchedGame(null);
  sessionStorage.setItem(isDisplayStorageKey, "yes");
  for (const listener of listeners) listener();
}

export function stopBeingGameDisplay(): void {
  sessionStorage.removeItem(isDisplayStorageKey);
  rememberWatchedGame(null);
  for (const listener of listeners) listener();
}

export function readGameDisplayIdentity(): GameDisplayIdentity {
  return {
    isGameDisplay: true,
    watchedGameId: readWatchedGame() ?? undefined,
    // Says whose device this is, while only known players may watch.
    secretKey: localStorage.getItem("gambit-secret-key") ?? undefined,
  };
}

export function readWatchedGame(): string | null {
  return sessionStorage.getItem(watchedGameStorageKey);
}

export function rememberWatchedGame(gameId: string | null): void {
  if (gameId === null) sessionStorage.removeItem(watchedGameStorageKey);
  else sessionStorage.setItem(watchedGameStorageKey, gameId);
}
