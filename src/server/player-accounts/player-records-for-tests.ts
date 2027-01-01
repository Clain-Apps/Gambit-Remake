import { normalizePlayerName } from "./player-name";
import type {
  KnownPlayer,
  LinkRequest,
  PlayerDetails,
  PlayerRecords,
  SavedPasskey,
} from "./player-records";

// Records kept in memory, which behave as the database does.
export function createPlayerRecordsForTests(): PlayerRecords {
  const players = new Map<string, PlayerDetails>();
  // The latest used is last.
  let uses: { deviceFingerprint: string; playerId: string; ipAddress?: string }[] = [];
  const passkeys = new Map<string, SavedPasskey>();
  const firstSeen = new Map<string, Date>();
  // Counts up, so that two players are never first seen at the same moment.
  let moment = 0;
  let linkRequests: LinkRequest[] = [];

  function hasPasskey(playerId: string): boolean {
    return [...passkeys.values()].some((passkey) => passkey.playerId === playerId);
  }

  function addUse(deviceFingerprint: string, playerId: string, ipAddress?: string): void {
    const earlier = uses.find(
      (use) => use.deviceFingerprint === deviceFingerprint && use.playerId === playerId,
    );
    uses = uses.filter((use) => use !== earlier);
    uses.push({ deviceFingerprint, playerId, ipAddress: ipAddress ?? earlier?.ipAddress });
  }

  function readKnownPlayer(playerId: string): KnownPlayer | undefined {
    const player = players.get(playerId);
    if (player === undefined) return undefined;
    const theirUses = uses.filter((use) => use.playerId === playerId);
    return {
      playerId,
      name: player.name,
      hasPasskey: hasPasskey(playerId),
      firstSeenAt: firstSeen.get(playerId)!,
      deviceFingerprints: theirUses.map(({ deviceFingerprint }) => deviceFingerprint),
      ipAddresses: theirUses.flatMap(({ ipAddress }) => ipAddress ?? []),
    };
  }

  return {
    async listDeviceProfiles(deviceFingerprint) {
      return uses
        .filter((use) => use.deviceFingerprint === deviceFingerprint)
        .toReversed()
        .map(({ playerId }) => ({
          playerId,
          name: players.get(playerId)!.name,
          manager: players.get(playerId)!.manager,
          hasPasskey: hasPasskey(playerId),
        }));
    },
    async rememberPlayer(playerId, deviceFingerprint, details) {
      players.set(playerId, details);
      if (!firstSeen.has(playerId)) firstSeen.set(playerId, new Date((moment += 1)));
      addUse(deviceFingerprint, playerId, details.ipAddress);
    },
    async linkDevice(deviceFingerprint, playerId) {
      addUse(deviceFingerprint, playerId);
    },
    async findPlayer(playerId) {
      return readKnownPlayer(playerId);
    },
    async findPlayersNamed(normalizedName) {
      return [...players.keys()]
        .filter((id) => normalizePlayerName(players.get(id)!.name) === normalizedName)
        .map((id) => readKnownPlayer(id)!);
    },
    async mergePlayers(fromPlayerId, intoPlayerId) {
      for (const use of uses.filter((other) => other.playerId === fromPlayerId)) {
        addUse(use.deviceFingerprint, intoPlayerId, use.ipAddress);
      }
      uses = uses.filter((use) => use.playerId !== fromPlayerId);
      players.delete(fromPlayerId);
      linkRequests = linkRequests.filter(
        (request) => request.fromPlayerId !== fromPlayerId && request.toPlayerId !== fromPlayerId,
      );
    },
    async addLinkRequest(request) {
      linkRequests.push({ ...request, id: `request-${linkRequests.length}` });
    },
    async findLinkRequestFrom(playerId) {
      return linkRequests.find((request) => request.fromPlayerId === playerId);
    },
    async findLinkRequestTo(playerId) {
      return linkRequests.find(
        (request) => request.toPlayerId === playerId && request.answer === undefined,
      );
    },
    async answerLinkRequest(requestId, answer) {
      linkRequests = linkRequests.map((request) =>
        request.id === requestId ? { ...request, answer } : request,
      );
    },
    async addPasskey(passkey) {
      passkeys.set(passkey.credentialId, passkey);
    },
    async findPasskey(credentialId) {
      return passkeys.get(credentialId);
    },
    async updatePasskeyCounter(credentialId, counter) {
      const passkey = passkeys.get(credentialId);
      if (passkey !== undefined) passkeys.set(credentialId, { ...passkey, counter });
    },
  };
}
