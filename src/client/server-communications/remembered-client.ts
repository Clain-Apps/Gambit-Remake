import type { ClientIdentity } from "@/shared-types/communications/client-identity";
import { managerPortraits, type ManagerPortrait } from "@/shared-types/game/portrait";
import { createRandomId } from "./create-random-id";

const secretKeyStorageKey = "gambit-secret-key";
const playerNameStorageKey = "gambit-player-name";
const managerStorageKey = "gambit-manager";

// The browser remembers who this client is, so refreshing or coming back later needs no login.
export function readRememberedClient(): Omit<ClientIdentity, "isInGame"> {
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

export function readRememberedManager(): ManagerPortrait | undefined {
  const rememberedManager = localStorage.getItem(managerStorageKey);
  return managerPortraits.find((manager) => manager === rememberedManager);
}

export function rememberManager(manager: ManagerPortrait | null): void {
  if (manager === null) localStorage.removeItem(managerStorageKey);
  else localStorage.setItem(managerStorageKey, manager);
}

function createSecretKey(): string {
  const secretKey = createRandomId();
  localStorage.setItem(secretKeyStorageKey, secretKey);
  return secretKey;
}
