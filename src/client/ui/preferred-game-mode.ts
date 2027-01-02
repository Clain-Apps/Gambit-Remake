import { gameModes, type GameMode } from "@/shared-types/game/game-mode";

const gameModeStorageKey = "gambit-game-mode";

const listeners = new Set<() => void>();

// The mode this player's games start in, on this device.
export function readPreferredGameMode(): GameMode {
  const remembered = localStorage.getItem(gameModeStorageKey);
  return gameModes.find((mode) => mode === remembered) ?? "advanced";
}

export function setPreferredGameMode(gameMode: GameMode): void {
  localStorage.setItem(gameModeStorageKey, gameMode);
  for (const listener of listeners) listener();
}

// Returns how to stop listening.
export function subscribeToPreferredGameMode(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}
