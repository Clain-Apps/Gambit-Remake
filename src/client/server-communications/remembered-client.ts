import type { ClientIdentity } from "@/shared-types/communications/client-identity";
import { managerPortraits, type ManagerPortrait } from "@/shared-types/game/portrait";
import { readAllowsRecording, readVisit } from "@/client/player-journey/visit";
import { createRandomId } from "./create-random-id";

const secretKeyStorageKey = "gambit-secret-key";
const playerNameStorageKey = "gambit-player-name";
const managerStorageKey = "gambit-manager";
const nameChosenStorageKey = "gambit-name-chosen";

// This page, until it is refreshed or closed.
const pageId = createRandomId();

// The browser remembers who this client is, so refreshing or coming back later needs no login.
export function readRememberedClient(): Omit<ClientIdentity, "isInGame" | "isReconnecting"> {
  return {
    secretKey: localStorage.getItem(secretKeyStorageKey) ?? createSecretKey(),
    pageId,
    playerName: localStorage.getItem(playerNameStorageKey) ?? undefined,
    manager: readRememberedManager(),
    hasChosenName: sessionStorage.getItem(nameChosenStorageKey) !== null,
    allowsRecording: readAllowsRecording(),
    visit: readVisit(),
  };
}

export function rememberPlayerName(playerName: string): void {
  localStorage.setItem(playerNameStorageKey, playerName);
}

// Lasts as long as the tab, so that closing the app asks again who is playing on a shared device.
export function markNameChosen(): void {
  sessionStorage.setItem(nameChosenStorageKey, "yes");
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

// For a player whose record has been deleted. The key stays, because others may play on this device and
// the server no longer knows it as this player's.
export function forgetClient(): void {
  forgetPlayerName();
  rememberManager(null);
  sessionStorage.clear();
}
