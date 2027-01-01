import type { PlayerDetails, PlayerRecords, SavedPasskey } from "./player-records";

// Records kept in memory, which behave as the database does.
export function createPlayerRecordsForTests(): PlayerRecords {
  const players = new Map<string, PlayerDetails>();
  const playerIdsByKey = new Map<string, string>();
  const passkeys = new Map<string, SavedPasskey>();

  return {
    async findPlayerByBrowserKey(keyFingerprint) {
      const playerId = playerIdsByKey.get(keyFingerprint);
      if (playerId === undefined) return undefined;
      const hasPasskey = [...passkeys.values()].some((passkey) => passkey.playerId === playerId);
      return { playerId, hasPasskey };
    },
    async findProfile(playerId) {
      const player = players.get(playerId);
      return player && { name: player.name, manager: player.manager };
    },
    async rememberPlayer(playerId, keyFingerprint, details) {
      players.set(playerId, details);
      playerIdsByKey.set(keyFingerprint, playerId);
    },
    async linkBrowserKey(keyFingerprint, playerId) {
      playerIdsByKey.set(keyFingerprint, playerId);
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
