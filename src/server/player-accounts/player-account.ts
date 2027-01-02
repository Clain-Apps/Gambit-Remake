import type { ManagerPortrait } from "@/shared-types/game/portrait";
import type { Player } from "@/shared-types/player";
import { findPlayerIdOnDevice } from "./identify-player";
import { normalizePlayerName } from "./player-name";
import type { PlayerRecords } from "./player-records";

// What came with the connection that says something about the device.
export type ConnectionDetails = {
  headers: Partial<Record<string, string | string[]>>;
  address: string;
};

// The player on one connection: who they are, and keeping their record up to date.
export type PlayerAccount = {
  playerId: string;
  deviceFingerprint: string;
  ipAddress: string;
  userAgent?: string;
  savedManager(): ManagerPortrait | undefined;
  // False when that name means somebody else on this device.
  isThisPlayer(playerName: string): Promise<boolean>;
  // False when new players are not being taken and this name is nobody known on this device.
  mayEnterAs(playerName: string): Promise<boolean>;
  // Whether somebody on other devices has saved a profile under that name, which nobody here goes by.
  isSavedElsewhere(playerName: string): Promise<boolean>;
  rememberPlayer(player: Player): void;
  // For when they have asked to be forgotten.
  stopRemembering(): void;
  // Undefined when there is nothing to keep it in.
  readInviteCode(): Promise<string | undefined>;
  findInviterId(inviteCode: string): Promise<string | undefined>;
  // Resolves once what has been remembered is written.
  whenRemembered(): Promise<void>;
};

export function createPlayerAccount(
  playerRecords: PlayerRecords | undefined,
  { playerId, savedManager }: { playerId: string; savedManager?: ManagerPortrait },
  deviceFingerprint: string,
  { headers, address }: ConnectionDetails,
  isOpenToNewPlayers = true,
): PlayerAccount {
  // One write after another, so that two in a row cannot both try to create the record.
  let writing = Promise.resolve();
  let latestManager = savedManager;
  let isForgotten = false;

  function readHeader(name: string): string | undefined {
    const value = headers[name];
    return (Array.isArray(value) ? value.join(",") : value)?.slice(0, 300);
  }

  // The web server in front of the application adds the address it heard from at the end.
  const ipAddress = readHeader("x-forwarded-for")?.split(",").at(-1)?.trim() ?? address;
  const userAgent = readHeader("user-agent");

  async function isThisPlayer(playerName: string): Promise<boolean> {
    if (playerRecords === undefined) return true;
    try {
      await writing;
      const profiles = await playerRecords.listDeviceProfiles(deviceFingerprint);
      return (
        (await findPlayerIdOnDevice(playerRecords, profiles, deviceFingerprint, playerName)) ===
        playerId
      );
    } catch (error: unknown) {
      console.error("Could not check a player's name.", error);
      return true;
    }
  }

  async function mayEnterAs(playerName: string): Promise<boolean> {
    if (isOpenToNewPlayers) return true;
    // Shut when it cannot tell.
    if (playerRecords === undefined) return false;
    try {
      await writing;
      const profiles = await playerRecords.listDeviceProfiles(deviceFingerprint);
      const id = await findPlayerIdOnDevice(playerRecords, profiles, deviceFingerprint, playerName);
      return profiles.some((profile) => profile.playerId === id);
    } catch (error: unknown) {
      console.error("Could not check who may enter.", error);
      return false;
    }
  }

  async function isSavedElsewhere(playerName: string): Promise<boolean> {
    if (playerRecords === undefined) return false;
    try {
      const normalizedName = normalizePlayerName(playerName);
      const profiles = await playerRecords.listDeviceProfiles(deviceFingerprint);
      const isKnownHere = profiles.some(({ name }) => normalizePlayerName(name) === normalizedName);
      return !isKnownHere && (await playerRecords.isNameSaved(normalizedName));
    } catch (error: unknown) {
      console.error("Could not look for a saved profile.", error);
      return false;
    }
  }

  function rememberPlayer({ name, chosenManager }: Player): void {
    latestManager = chosenManager ?? latestManager;
    if (playerRecords === undefined || isForgotten) return;
    const details = {
      name,
      manager: chosenManager,
      ipAddress,
      device: userAgent,
      language: readHeader("accept-language"),
    };
    writing = writing
      .then(() => playerRecords.rememberPlayer(playerId, deviceFingerprint, details))
      .catch((error: unknown) => console.error("Could not keep a player's record.", error));
  }

  async function readInviteCode(): Promise<string | undefined> {
    await writing;
    return await playerRecords?.readInviteCode(playerId);
  }

  async function findInviterId(inviteCode: string): Promise<string | undefined> {
    return (await playerRecords?.findInviter(inviteCode))?.playerId;
  }

  return {
    playerId,
    deviceFingerprint,
    ipAddress,
    userAgent,
    savedManager: () => latestManager,
    isThisPlayer,
    mayEnterAs,
    isSavedElsewhere,
    rememberPlayer,
    stopRemembering: () => {
      isForgotten = true;
    },
    readInviteCode,
    findInviterId,
    whenRemembered: () => writing,
  };
}
