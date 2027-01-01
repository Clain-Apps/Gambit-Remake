import type { ProfileStatus } from "@/shared-types/player-accounts/account-messages";
import type { Player } from "@/shared-types/player";
import type { PlayerRecords } from "./player-records";

// What came with the connection that says something about the device.
export type ConnectionDetails = {
  headers: Partial<Record<string, string | string[]>>;
  address: string;
};

// Works out who has connected, from the key their browser keeps. A browser that the records know is
// the player it belongs to. Any other is a new player, whose id is the key's fingerprint: if they have
// a passkey, signing in with it links this browser to their record. A passkey cannot be looked for
// without the player's touch, so it cannot be tried first.
export async function identifyPlayer(
  playerRecords: PlayerRecords | undefined,
  keyFingerprint: string,
): Promise<{ playerId: string; profileStatus: ProfileStatus }> {
  const unknownPlayer = { playerId: keyFingerprint };
  if (playerRecords === undefined) return { ...unknownPlayer, profileStatus: "unavailable" };
  try {
    const knownPlayer = await playerRecords.findPlayerByBrowserKey(keyFingerprint);
    if (knownPlayer === undefined) return { ...unknownPlayer, profileStatus: "unsaved" };
    return {
      playerId: knownPlayer.playerId,
      profileStatus: knownPlayer.hasPasskey ? "saved" : "unsaved",
    };
  } catch (error: unknown) {
    // The game goes on without the database.
    console.error("Could not look up a player.", error);
    return { ...unknownPlayer, profileStatus: "unavailable" };
  }
}

// Returns the function that keeps one connection's player up to date in the records.
export function createPlayerRemembering(
  playerRecords: PlayerRecords | undefined,
  keyFingerprint: string,
  { headers, address }: ConnectionDetails,
): (player: Player) => void {
  // One write after another, so that two in a row cannot both try to create the record.
  let writing = Promise.resolve();

  function readHeader(name: string): string | undefined {
    const value = headers[name];
    return (Array.isArray(value) ? value.join(",") : value)?.slice(0, 300);
  }

  return function rememberPlayer({ id, name, chosenManager }: Player): void {
    if (playerRecords === undefined) return;
    const details = {
      name,
      manager: chosenManager,
      // The web server in front of the application adds the address it heard from at the end.
      ipAddress: readHeader("x-forwarded-for")?.split(",").at(-1)?.trim() ?? address,
      device: readHeader("user-agent"),
      language: readHeader("accept-language"),
    };
    writing = writing
      .then(() => playerRecords.rememberPlayer(id, keyFingerprint, details))
      .catch((error: unknown) => console.error("Could not keep a player's record.", error));
  };
}
