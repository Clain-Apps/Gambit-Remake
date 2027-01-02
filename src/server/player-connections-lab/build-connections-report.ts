import { describeDevice } from "@/server/player-accounts/describe-device";
import { describePasskey } from "@/server/player-accounts/describe-passkey";
import { findMergeCandidates, mergeRules } from "@/server/player-accounts/find-merge-candidates";
import type { PlayerRecord, PlayerRecords } from "@/server/player-accounts/player-records";
import type {
  ConnectionsReport,
  LabPlayer,
} from "@/shared-types/player-connections-lab/lab-messages";
import type { ConnectedPage } from "./connected-players";

// Comparing every record with every other grows fast, so only the latest seen are read.
const mostRecordsRead = 300;

export async function buildConnectionsReport(
  playerRecords: PlayerRecords | undefined,
  pages: ConnectedPage[],
  isInGame: (playerId: string) => boolean,
  isAdmin: (playerId: string) => boolean,
): Promise<ConnectionsReport> {
  const records = (await playerRecords?.listPlayerRecords(mostRecordsRead)) ?? [];
  const recordsById = new Map(records.map((record) => [record.playerId, record]));
  // One that is connected but was last seen long ago.
  for (const { playerId } of pages) {
    if (recordsById.has(playerId)) continue;
    const record = await playerRecords?.readPlayerRecord(playerId);
    if (record !== undefined) recordsById.set(playerId, record);
  }
  const pagesById = new Map(pages.map((page) => [page.playerId, page]));
  const offlineIds = [...recordsById.keys()].filter((playerId) => !pagesById.has(playerId));

  return {
    hasDatabase: playerRecords !== undefined,
    players: [...pagesById.keys(), ...offlineIds].map(readLabPlayer),
    mergeCandidates: findMergeCandidates([...recordsById.values()], new Set(pagesById.keys())),
    mergeRules,
  };

  function readLabPlayer(playerId: string): LabPlayer {
    const page = pagesById.get(playerId);
    const record = recordsById.get(playerId);
    return {
      playerId,
      isAdmin: isAdmin(playerId),
      name: record?.name ?? page?.name,
      connection: page && {
        connectedAt: page.connectedAt.toISOString(),
        device: describeDevice(page.userAgent),
        deviceShortId: page.deviceFingerprint.slice(0, 8),
        ipAddress: page.ipAddress,
        isInGame: isInGame(playerId),
      },
      record: record && readRecord(record),
    };
  }

  function readRecord(record: PlayerRecord): LabPlayer["record"] {
    return {
      firstSeenAt: record.firstSeenAt.toISOString(),
      lastSeenAt: record.lastSeenAt.toISOString(),
      isIntroduced: record.introducedAt !== undefined,
      gamesFinished: record.gamesFinished,
      gamesWon: record.gamesWon,
      passkeys: record.passkeys.map(describePasskey),
      devices: record.devices.map((use) => ({
        shortId: use.deviceFingerprint.slice(0, 8),
        description: describeDevice(use.device),
        firstUsedAt: use.firstUsedAt.toISOString(),
        lastUsedAt: use.lastUsedAt.toISOString(),
        ipAddress: use.ipAddress,
        language: use.language?.split(",")[0],
      })),
    };
  }
}
