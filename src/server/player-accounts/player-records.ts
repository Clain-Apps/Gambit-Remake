import type { ManagerPortrait } from "@/shared-types/game/portrait";

// What is kept about somebody each time they are seen.
export type PlayerDetails = {
  name: string;
  manager?: ManagerPortrait;
  ipAddress?: string;
  device?: string;
  language?: string;
};

export type SavedPasskey = {
  credentialId: string;
  playerId: string;
  publicKey: Uint8Array<ArrayBuffer>;
  counter: number;
  transports: string[];
};

// Everything the application keeps about its players.
export type PlayerRecords = {
  findPlayerByBrowserKey(
    keyFingerprint: string,
  ): Promise<{ playerId: string; hasPasskey: boolean } | undefined>;
  findProfile(playerId: string): Promise<{ name: string; manager?: ManagerPortrait } | undefined>;
  // Creates their record the first time, and brings it up to date after that.
  rememberPlayer(playerId: string, keyFingerprint: string, details: PlayerDetails): Promise<void>;
  // From now on, that browser is this player.
  linkBrowserKey(keyFingerprint: string, playerId: string): Promise<void>;
  addPasskey(passkey: SavedPasskey): Promise<void>;
  findPasskey(credentialId: string): Promise<SavedPasskey | undefined>;
  updatePasskeyCounter(credentialId: string, counter: number): Promise<void>;
};
