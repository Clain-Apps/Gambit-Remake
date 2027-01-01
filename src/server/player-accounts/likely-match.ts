import { normalizePlayerName } from "./player-name";
import type { KnownPlayer, PlayerRecords } from "./player-records";

// A guess that somebody on a new device is a player already known: the same name, seen on the same
// network. Only a hint, because friends in one room share both a network and, sometimes, a name. Only
// somebody unverified, on this device alone, is ever asked, and only about a player who is verified or
// has been known for longer, so that the older of two is never asked whether they are the newer.
export async function findLikelyMatch(
  playerRecords: PlayerRecords,
  playerId: string,
  deviceFingerprint: string,
  ipAddress: string,
): Promise<KnownPlayer | undefined> {
  const player = await playerRecords.findPlayer(playerId);
  if (player === undefined || player.hasPasskey) return undefined;
  if (player.deviceFingerprints.some((other) => other !== deviceFingerprint)) return undefined;

  const namesakes = await playerRecords.findPlayersNamed(normalizePlayerName(player.name));
  return namesakes.find(
    (namesake) =>
      namesake.playerId !== playerId &&
      (namesake.hasPasskey || namesake.firstSeenAt < player.firstSeenAt) &&
      !namesake.deviceFingerprints.includes(deviceFingerprint) &&
      namesake.ipAddresses.some((other) => isSameNetwork(other, ipAddress)),
  );
}

// The first three parts of an older address, or the first four of a newer one, are the network's.
export function isSameNetwork(firstAddress: string, secondAddress: string): boolean {
  return readNetwork(firstAddress) === readNetwork(secondAddress);

  function readNetwork(address: string): string {
    const plain = address.replace(/^::ffff:/, "");
    return plain.includes(".")
      ? plain.split(".").slice(0, 3).join(".")
      : plain.split(":").slice(0, 4).join(":");
  }
}
