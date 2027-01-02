import type { ManagerPortrait } from "@/shared-types/game/portrait";
import type {
  PlayerExperience,
  ProfileStatus,
} from "@/shared-types/player-accounts/account-messages";
import { derivePlayerId, normalizePlayerName } from "./player-name";
import type { DeviceProfile, PlayerRecords } from "./player-records";

export type Identification = {
  playerId: string;
  profileStatus: ProfileStatus;
  // Everybody who has played on this device.
  deviceProfiles: DeviceProfile[];
  // False when nobody should go into the lobby yet: either they have no name, or more than one person
  // plays on this device and they have not said which they are.
  canEnter: boolean;
  savedManager?: ManagerPortrait;
  experience: PlayerExperience;
};

// Works out who has connected. The device is known by the key its browser keeps, and the people on it
// are told apart by name. A passkey cannot be looked for without the player's touch, so it cannot be
// tried here: signing in with it adds the device to their record.
export async function identifyPlayer(
  playerRecords: PlayerRecords | undefined,
  deviceFingerprint: string,
  {
    playerName,
    hasChosenName = false,
    resumeLobby = false,
    isPlaying = () => false,
    isOpenToNewPlayers = true,
  }: {
    playerName?: string;
    hasChosenName?: boolean;
    resumeLobby?: boolean;
    // Whether somebody is in a running game, which they must not be moved out of.
    isPlaying?(playerId: string): boolean;
    // When it is not, only a player already known on this device gets in.
    isOpenToNewPlayers?: boolean;
  } = {},
): Promise<Identification> {
  const withoutRecords: Identification = {
    playerId: deviceFingerprint,
    profileStatus: "unavailable",
    deviceProfiles: [],
    canEnter: isOpenToNewPlayers && resumeLobby && playerName !== undefined,
    // Nobody can be told apart from a newcomer, so nobody is made to sit through the introduction.
    experience: { isIntroduced: true, gamesFinished: 0 },
  };
  if (playerRecords === undefined) return withoutRecords;

  try {
    await applyConfirmedLinks(playerRecords, deviceFingerprint, isPlaying);
    const deviceProfiles = await playerRecords.listDeviceProfiles(deviceFingerprint);
    const playerId = await findPlayerIdOnDevice(
      playerRecords,
      deviceProfiles,
      deviceFingerprint,
      playerName,
    );
    const profile = deviceProfiles.find((other) => other.playerId === playerId);
    return {
      playerId,
      profileStatus: profile?.hasPasskey ? "saved" : "unsaved",
      deviceProfiles,
      canEnter:
        resumeLobby &&
        (isOpenToNewPlayers || profile !== undefined) &&
        playerName !== undefined &&
        (hasChosenName || deviceProfiles.length <= 1 || isPlaying(playerId)),
      savedManager: profile?.manager,
      experience: profile?.experience ?? { isIntroduced: false, gamesFinished: 0 },
    };
  } catch (error: unknown) {
    // The game goes on without the database.
    console.error("Could not look up a player.", error);
    return withoutRecords;
  }
}

// A record the device is not linked to belongs to somebody it was told to forget. Whoever is on it now is
// a stranger, including on the first device, which would otherwise share its id with that record.
export async function findPlayerIdOnDevice(
  playerRecords: PlayerRecords,
  deviceProfiles: DeviceProfile[],
  deviceFingerprint: string,
  playerName: string | undefined,
): Promise<string> {
  const playerId = choosePlayerId(deviceProfiles, deviceFingerprint, playerName);
  if (deviceProfiles.some((profile) => profile.playerId === playerId)) return playerId;
  if ((await playerRecords.findPlayer(playerId)) === undefined) return playerId;
  return derivePlayerId(deviceFingerprint, `forgotten:${normalizePlayerName(playerName ?? "")}`);
}

// The player this name means on this device.
export function choosePlayerId(
  deviceProfiles: DeviceProfile[],
  deviceFingerprint: string,
  playerName: string | undefined,
): string {
  if (playerName === undefined) {
    if (deviceProfiles.length === 1) return deviceProfiles[0].playerId;
    return deviceProfiles.length === 0 ? deviceFingerprint : derivePlayerId(deviceFingerprint, "");
  }
  const normalizedName = normalizePlayerName(playerName);
  // A verified player comes before a namesake who is not.
  const namesakes = deviceProfiles
    .filter(({ name }) => normalizePlayerName(name) === normalizedName)
    .toSorted((first, second) => Number(second.hasPasskey) - Number(first.hasPasskey));
  if (namesakes.length > 0) return namesakes[0].playerId;
  // The first person on a device is known by the device.
  return deviceProfiles.length === 0
    ? deviceFingerprint
    : derivePlayerId(deviceFingerprint, normalizedName);
}

// Merges whoever was newly on this device into the player who has since confirmed that they are them.
async function applyConfirmedLinks(
  playerRecords: PlayerRecords,
  deviceFingerprint: string,
  isPlaying: (playerId: string) => boolean,
): Promise<void> {
  for (const { playerId } of await playerRecords.listDeviceProfiles(deviceFingerprint)) {
    const request = await playerRecords.findLinkRequestFrom(playerId);
    if (request?.answer !== "same" || isPlaying(playerId)) continue;
    await playerRecords.mergePlayers(playerId, request.toPlayerId);
  }
}
