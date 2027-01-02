import type { ManagerPortrait } from "@/shared-types/game/portrait";
import type {
  PlayerExperience,
  PlayerProfile,
} from "@/shared-types/player-accounts/account-messages";

// What is kept about somebody, and the device they are on, each time they are seen.
export type PlayerDetails = {
  name: string;
  manager?: ManagerPortrait;
  ipAddress?: string;
  device?: string;
  language?: string;
};

// One of the players who have used a device.
export type DeviceProfile = {
  playerId: string;
  name: string;
  manager?: ManagerPortrait;
  hasPasskey: boolean;
  experience: PlayerExperience;
};

// A player, and where they have been seen, to compare a newcomer with.
export type KnownPlayer = {
  playerId: string;
  name: string;
  hasPasskey: boolean;
  firstSeenAt: Date;
  deviceFingerprints: string[];
  ipAddresses: string[];
};

export type LinkRequest = {
  id: string;
  fromPlayerId: string;
  toPlayerId: string;
  deviceKind: string;
  code: string;
  // Missing until the player who was asked has answered.
  answer?: "same" | "different";
};

export type SavedPasskey = {
  credentialId: string;
  deviceFingerprint?: string;
  label?: string;
  playerId: string;
  publicKey: Uint8Array<ArrayBuffer>;
  counter: number;
  transports: string[];
  aaguid?: string;
  attachment?: string;
  isSyncable?: boolean;
  isBackedUp?: boolean;
  createdOnFingerprint?: string;
  createdOnDevice?: string;
};

// A passkey as it is read back, with when it was made and last used.
export type KeptPasskey = SavedPasskey & {
  createdAt: Date;
  lastUsedAt?: Date;
  lastUsedFingerprint?: string;
  lastUsedDevice?: string;
};

// What changes each time a passkey is used.
export type PasskeyUse = {
  localDevice?: string;
  counter: number;
  isBackedUp: boolean;
  // Missing when it was used from a page that does not say which browser it is.
  deviceFingerprint?: string;
  device?: string;
};

// Everything kept about one player.
export type PlayerRecord = {
  playerId: string;
  name: string;
  manager?: ManagerPortrait;
  firstSeenAt: Date;
  lastSeenAt: Date;
  introducedAt?: Date;
  gamesFinished: number;
  gamesWon: number;
  devices: {
    deviceFingerprint: string;
    firstUsedAt: Date;
    lastUsedAt: Date;
    ipAddress?: string;
    device?: string;
    language?: string;
  }[];
  passkeys: KeptPasskey[];
  // Their own question of whether they are somebody else, if they have asked it.
  linkRequest?: Pick<LinkRequest, "toPlayerId" | "answer">;
};

// Everything the application keeps about its players.
export type PlayerRecords = {
  // Whoever has played on this device, the latest first.
  listDeviceProfiles(deviceFingerprint: string): Promise<DeviceProfile[]>;
  // Creates their record the first time, and brings it up to date after that. The device becomes one of
  // theirs.
  rememberPlayer(
    playerId: string,
    deviceFingerprint: string,
    details: PlayerDetails,
  ): Promise<void>;
  linkDevice(deviceFingerprint: string, playerId: string): Promise<void>;
  findPlayer(playerId: string): Promise<KnownPlayer | undefined>;
  // The latest seen first.
  findPlayersNamed(normalizedName: string): Promise<KnownPlayer[]>;
  // Whether anybody with that name has saved their profile.
  isNameSaved(normalizedName: string): Promise<boolean>;
  // Moves one player's devices and passkeys to another, and forgets the first.
  mergePlayers(fromPlayerId: string, intoPlayerId: string): Promise<void>;
  // They have finished or skipped the introduction.
  markIntroduced(playerId: string): Promise<void>;
  addFinishedGame(playerId: string, hasWon: boolean): Promise<void>;
  // The code in the link they send to friends, made the first time it is asked for.
  readInviteCode(playerId: string): Promise<string>;
  findInviter(inviteCode: string): Promise<(PlayerProfile & { playerId: string }) | undefined>;
  // Everything kept about them, and everything recorded of how they played.
  deletePlayer(playerId: string): Promise<void>;
  addLinkRequest(request: Omit<LinkRequest, "id" | "answer">): Promise<void>;
  findLinkRequestFrom(playerId: string): Promise<LinkRequest | undefined>;
  // One that is still waiting for this player's answer.
  findLinkRequestTo(playerId: string): Promise<LinkRequest | undefined>;
  answerLinkRequest(requestId: string, answer: "same" | "different"): Promise<void>;
  storedData(
    playerId: string,
  ): Promise<import("@/shared-types/player-accounts/account-messages").AccountDetails["data"]>;
  removeItem(playerId: string, kind: string, id: string): Promise<boolean>;
  addPasskey(passkey: SavedPasskey): Promise<void>;
  renamePasskey(playerId: string, credentialId: string, label: string): Promise<boolean>;
  listPasskeys(playerId: string): Promise<KeptPasskey[]>;
  findPasskey(credentialId: string): Promise<KeptPasskey | undefined>;
  recordPasskeyUse(credentialId: string, use: PasskeyUse): Promise<void>;
  readPlayerRecord(playerId: string): Promise<PlayerRecord | undefined>;
  // The latest seen first.
  listPlayerRecords(limit: number): Promise<PlayerRecord[]>;
};
