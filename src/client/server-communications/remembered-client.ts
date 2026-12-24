import type { ClientIdentity } from "@/shared-types/communications/client-identity";
import { createRandomId } from "./create-random-id";

const secretKeyStorageKey = "gambit-secret-key";
const playerNameStorageKey = "gambit-player-name";
const isInGameStorageKey = "gambit-is-in-game";

// The browser remembers who this client is, so refreshing or coming back later needs no login.
export function readRememberedClient(): ClientIdentity {
  return {
    secretKey: localStorage.getItem(secretKeyStorageKey) ?? createSecretKey(),
    playerName: localStorage.getItem(playerNameStorageKey) ?? undefined,
    isInGame: sessionStorage.getItem(isInGameStorageKey) !== null,
  };
}

// Lasts through a refresh, but not through closing the app: whoever opens it again starts in the lobby.
export function rememberIsInGame(isInGame: boolean): void {
  if (isInGame) sessionStorage.setItem(isInGameStorageKey, "yes");
  else sessionStorage.removeItem(isInGameStorageKey);
}

export function rememberPlayerName(playerName: string): void {
  localStorage.setItem(playerNameStorageKey, playerName);
}

export function forgetPlayerName(): void {
  localStorage.removeItem(playerNameStorageKey);
}

function createSecretKey(): string {
  const secretKey = createRandomId();
  localStorage.setItem(secretKeyStorageKey, secretKey);
  return secretKey;
}
