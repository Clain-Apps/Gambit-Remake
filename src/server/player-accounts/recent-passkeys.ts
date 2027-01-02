import type { PlayerRecords } from "./player-records";

const trustedForMilliseconds = 30 * 60 * 1000;

// Who has lately shown a passkey on each browser, so that they are not asked again on the next page.
// In memory only, so a restart forgets it.
export type RecentPasskeys = {
  note(deviceFingerprint: string, playerId: string, credentialId: string): void;
  // Somebody else may have been handed the browser, so what was shown before no longer counts.
  keepOnlyFor(deviceFingerprint: string, playerId: string): void;
  // Undefined once it is too long ago, the passkey is gone, or the browser has been forgotten.
  findPlayerId(deviceFingerprint: string): Promise<string | undefined>;
};

export function createRecentPasskeys(
  playerRecords: PlayerRecords | undefined,
  readTime: () => number = Date.now,
): RecentPasskeys {
  const shownOnBrowsers = new Map<
    string,
    { playerId: string; credentialId: string; shownAt: number }
  >();

  function forgetOld(): void {
    for (const [deviceFingerprint, { shownAt }] of shownOnBrowsers) {
      if (readTime() - shownAt >= trustedForMilliseconds) shownOnBrowsers.delete(deviceFingerprint);
    }
  }

  return {
    note(deviceFingerprint, playerId, credentialId) {
      forgetOld();
      shownOnBrowsers.set(deviceFingerprint, { playerId, credentialId, shownAt: readTime() });
    },
    keepOnlyFor(deviceFingerprint, playerId) {
      if (shownOnBrowsers.get(deviceFingerprint)?.playerId !== playerId)
        shownOnBrowsers.delete(deviceFingerprint);
    },
    async findPlayerId(deviceFingerprint) {
      forgetOld();
      const shown = shownOnBrowsers.get(deviceFingerprint);
      if (shown === undefined || playerRecords === undefined) return undefined;
      const passkey = await playerRecords.findPasskey(shown.credentialId);
      const profiles = await playerRecords.listDeviceProfiles(deviceFingerprint);
      const isStillTheirs =
        passkey?.playerId === shown.playerId &&
        profiles.some(({ playerId }) => playerId === shown.playerId);
      return isStillTheirs ? shown.playerId : undefined;
    },
  };
}
