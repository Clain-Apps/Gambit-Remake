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
    secretKey: identityStorage().getItem(secretKeyStorageKey) ?? createSecretKey(),
    pageId,
    playerName: identityStorage().getItem(playerNameStorageKey) ?? undefined,
    manager: readRememberedManager(),
    hasChosenName: sessionStorage.getItem(nameChosenStorageKey) !== null,
    allowsRecording: readAllowsRecording(),
    visit: readVisit(),
  };
}

// Undefined on a browser nobody has played on.
export function readBrowserKey(): string | undefined {
  return identityStorage().getItem(secretKeyStorageKey) ?? undefined;
}

export function rememberPlayerName(playerName: string): void {
  identityStorage().setItem(playerNameStorageKey, playerName);
}

// Lasts as long as the tab, so that closing the app asks again who is playing on a shared device.
export function markNameChosen(): void {
  sessionStorage.setItem(nameChosenStorageKey, "yes");
}

function forgetPlayerName(): void {
  identityStorage().removeItem(playerNameStorageKey);
}

export function readRememberedManager(): ManagerPortrait | undefined {
  const rememberedManager = identityStorage().getItem(managerStorageKey);
  return managerPortraits.find((manager) => manager === rememberedManager);
}

export function rememberManager(manager: ManagerPortrait | null): void {
  if (manager === null) identityStorage().removeItem(managerStorageKey);
  else identityStorage().setItem(managerStorageKey, manager);
}

function createSecretKey(): string {
  const secretKey = createRandomId();
  identityStorage().setItem(secretKeyStorageKey, secretKey);
  return secretKey;
}

// For a player whose record has been deleted. The key stays, because others may play on this device and
// the server no longer knows it as this player's.
export function forgetClient(): void {
  forgetPlayerName();
  rememberManager(null);
  sessionStorage.clear();
}

// A different player gets a fresh browser identity for this tab, even with the same name.
export function isVisitingPlayer(): boolean {
  return sessionStorage.getItem(secretKeyStorageKey) !== null;
}
function identityStorage() {
  return isVisitingPlayer() ? sessionStorage : localStorage;
}
export function switchPlayer(): void {
  const visiting = isVisitingPlayer();
  for (const key of [
    secretKeyStorageKey,
    playerNameStorageKey,
    managerStorageKey,
    nameChosenStorageKey,
    "gambit-profile-unlock",
    "gambit-visit",
  ])
    sessionStorage.removeItem(key);
  if (!visiting) sessionStorage.setItem(secretKeyStorageKey, createRandomId());
  window.location.reload();
}
