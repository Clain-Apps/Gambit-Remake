import type { PlayerExperience } from "@/shared-types/player-accounts/account-messages";
import { normalizePlayerName } from "./player-name";
import type {
  KeptPasskey,
  KnownPlayer,
  LinkRequest,
  PlayerDetails,
  PlayerRecord,
  PlayerRecords,
} from "./player-records";

// Records kept in memory, which behave as the database does.
export function createPlayerRecordsForTests(): PlayerRecords {
  const players = new Map<string, PlayerDetails>();
  // The latest used is last.
  let uses: { deviceFingerprint: string; playerId: string; ipAddress?: string }[] = [];
  const passkeys = new Map<string, KeptPasskey>();
  const firstSeen = new Map<string, Date>();
  // Counts up, so that two players are never first seen at the same moment.
  let moment = 0;
  let linkRequests: LinkRequest[] = [];
  const experiences = new Map<string, PlayerExperience>();
  const invites = new Map<string, string>();

  function readExperience(playerId: string): PlayerExperience {
    return experiences.get(playerId) ?? { isIntroduced: false, gamesFinished: 0 };
  }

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

  function readRecord(playerId: string): PlayerRecord | undefined {
    const player = players.get(playerId);
    if (player === undefined) return undefined;
    const seenAt = firstSeen.get(playerId)!;
    const request = linkRequests.find((other) => other.fromPlayerId === playerId);
    return {
      playerId,
      name: player.name,
      manager: player.manager,
      firstSeenAt: seenAt,
      lastSeenAt: seenAt,
      gamesFinished: readExperience(playerId).gamesFinished,
      gamesWon: 0,
      devices: uses
        .filter((use) => use.playerId === playerId)
        .map(({ deviceFingerprint, ipAddress }) => ({
          deviceFingerprint,
          firstUsedAt: seenAt,
          lastUsedAt: seenAt,
          ipAddress,
        })),
      passkeys: [...passkeys.values()].filter((passkey) => passkey.playerId === playerId),
      linkRequest: request && { toPlayerId: request.toPlayerId, answer: request.answer },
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
          experience: readExperience(playerId),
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
    async isNameSaved(normalizedName) {
      return [...players].some(
        ([id, { name }]) => normalizePlayerName(name) === normalizedName && hasPasskey(id),
      );
    },
    async mergePlayers(fromPlayerId, intoPlayerId) {
      for (const passkey of passkeys.values()) {
        if (passkey.playerId !== fromPlayerId) continue;
        passkeys.set(passkey.credentialId, { ...passkey, playerId: intoPlayerId });
      }
      for (const use of uses.filter((other) => other.playerId === fromPlayerId)) {
        addUse(use.deviceFingerprint, intoPlayerId, use.ipAddress);
      }
      uses = uses.filter((use) => use.playerId !== fromPlayerId);
      players.delete(fromPlayerId);
      linkRequests = linkRequests.filter(
        (request) => request.fromPlayerId !== fromPlayerId && request.toPlayerId !== fromPlayerId,
      );
    },
    async markIntroduced(playerId) {
      experiences.set(playerId, { ...readExperience(playerId), isIntroduced: true });
    },
    async addFinishedGame(playerId) {
      const experience = readExperience(playerId);
      experiences.set(playerId, { ...experience, gamesFinished: experience.gamesFinished + 1 });
    },
    async readInviteCode(playerId) {
      const existing = [...invites].find(([, inviterId]) => inviterId === playerId);
      const code = existing?.[0] ?? `invite-${invites.size}`;
      invites.set(code, playerId);
      return code;
    },
    async findInviter(inviteCode) {
      const playerId = invites.get(inviteCode);
      const player = playerId === undefined ? undefined : players.get(playerId);
      if (playerId === undefined || player === undefined) return undefined;
      return { playerId, name: player.name, manager: player.manager };
    },
    async deletePlayer(playerId) {
      players.delete(playerId);
      uses = uses.filter((use) => use.playerId !== playerId);
      for (const passkey of passkeys.values()) {
        if (passkey.playerId === playerId) passkeys.delete(passkey.credentialId);
      }
      for (const [code, inviterId] of invites) if (inviterId === playerId) invites.delete(code);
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
    async storedData() {
      return [];
    },
    async renamePasskey(playerId, credentialId, label) {
      const passkey = passkeys.get(credentialId);
      if (passkey?.playerId !== playerId) return false;
      passkeys.set(credentialId, { ...passkey, label });
      return true;
    },
    async removeItem(playerId, kind, id) {
      if (kind === "device") {
        const before = uses.length;
        uses = uses.filter((use) => use.playerId !== playerId || use.deviceFingerprint !== id);
        return uses.length < before;
      }
      if (
        kind !== "key" ||
        passkeys.get(id)?.playerId !== playerId ||
        [...passkeys.values()].filter((key) => key.playerId === playerId).length < 2
      )
        return false;
      return passkeys.delete(id);
    },
    async addPasskey(passkey) {
      passkeys.set(passkey.credentialId, { ...passkey, createdAt: new Date((moment += 1)) });
    },
    async listPasskeys(playerId) {
      return [...passkeys.values()].filter((passkey) => passkey.playerId === playerId);
    },
    async findPasskey(credentialId) {
      return passkeys.get(credentialId);
    },
    async recordPasskeyUse(credentialId, { counter, isBackedUp, deviceFingerprint, device }) {
      const passkey = passkeys.get(credentialId);
      if (passkey === undefined) return;
      passkeys.set(credentialId, {
        ...passkey,
        counter,
        isBackedUp,
        lastUsedAt: new Date((moment += 1)),
        lastUsedFingerprint: deviceFingerprint,
        lastUsedDevice: device,
      });
    },
    async readPlayerRecord(playerId) {
      return readRecord(playerId);
    },
    async listPlayerRecords(limit) {
      return [...players.keys()].slice(0, limit).map((playerId) => readRecord(playerId)!);
    },
  };
}
