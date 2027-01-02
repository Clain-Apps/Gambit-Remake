import type { ProfileSummary } from "@/shared-types/player-accounts/account-messages";
import { describeDevice } from "./describe-device";
import { describePasskey } from "./describe-passkey";
import type { PlayerRecord } from "./player-records";

// What a player is shown of their own record. No addresses: they are of no use to them.
export function summarizeProfile(
  record: PlayerRecord,
  thisDeviceFingerprint: string,
  needsProofToAddPasskey: boolean,
): ProfileSummary {
  return {
    name: record.name,
    needsProofToAddPasskey,
    firstSeenAt: record.firstSeenAt.toISOString(),
    gamesFinished: record.gamesFinished,
    passkeys: record.passkeys.map(describePasskey),
    devices: record.devices.map((use) => ({
      shortId: use.deviceFingerprint.slice(0, 8),
      description: describeDevice(use.device),
      isThisOne: use.deviceFingerprint === thisDeviceFingerprint,
      firstUsedAt: use.firstUsedAt.toISOString(),
      lastUsedAt: use.lastUsedAt.toISOString(),
    })),
  };
}
