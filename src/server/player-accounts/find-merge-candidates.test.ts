import { describe, expect, it } from "vitest";
import { findMergeCandidates } from "./find-merge-candidates";
import type { PlayerRecord } from "./player-records";

function player(playerId: string, name: string, changes: Partial<PlayerRecord> = {}): PlayerRecord {
  const now = new Date();
  return {
    playerId,
    name,
    firstSeenAt: now,
    lastSeenAt: now,
    gamesFinished: 0,
    gamesWon: 0,
    devices: [
      {
        deviceFingerprint: `${playerId}-browser`,
        firstUsedAt: now,
        lastUsedAt: now,
        ipAddress: "203.0.113.7",
      },
    ],
    passkeys: [],
    ...changes,
  };
}

const nobodyOnline = new Set<string>();

describe("possible merges", () => {
  it("flags the same name on the same network", () => {
    const pairs = findMergeCandidates(
      [player("a", "Frank"), player("b", "frank 😀")],
      nobodyOnline,
    );

    expect(pairs).toMatchObject([{ playerIds: ["a", "b"], score: 60, isFlagged: true }]);
  });

  it("never pairs different names, whatever else they share", () => {
    expect(findMergeCandidates([player("a", "Frank"), player("b", "Sam")], nobodyOnline)).toEqual(
      [],
    );
  });

  it("drops a pair once one has said they are not the other", () => {
    const asker = player("a", "Frank", {
      linkRequest: { toPlayerId: "b", answer: "different" },
    });

    expect(findMergeCandidates([player("b", "Frank"), asker], nobodyOnline)).toEqual([]);
  });

  it("thinks less of a pair that are both connected", () => {
    const records = [player("a", "Frank"), player("b", "Frank")];

    expect(findMergeCandidates(records, new Set(["a", "b"]))).toEqual([]);
  });
});
