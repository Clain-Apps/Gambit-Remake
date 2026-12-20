import type { ClientIdentity } from "@/shared-types/communications/client-identity";
import { createRandomId } from "./create-random-id";

const secretKeyStorageKey = "gambit-secret-key";
const playerNameStorageKey = "gambit-player-name";

// The browser remembers who this client is, so refreshing or coming back later needs no login.
export function readRememberedClient(): ClientIdentity {
  return {
    secretKey: localStorage.getItem(secretKeyStorageKey) ?? createSecretKey(),
    playerName: localStorage.getItem(playerNameStorageKey) ?? undefined,
  };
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
