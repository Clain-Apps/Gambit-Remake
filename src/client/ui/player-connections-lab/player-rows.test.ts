import { describe, expect, it } from "vitest";
import type { ConnectionsReport } from "@/shared-types/player-connections-lab/lab-messages";
import { filterRows, noFilters, readPlayerRows, sortRows } from "./player-rows";

const now = Date.parse("2027-01-02T12:00:00Z");

const report: ConnectionsReport = {
  hasDatabase: true,
  players: [
    {
      playerId: "frank",
      isAdmin: false,
      name: "Frank",
      connection: {
        connectedAt: "2027-01-02T11:00:00Z",
        device: "Windows computer · Edge",
        deviceShortId: "abc",
        ipAddress: "203.0.113.7",
        isInGame: false,
      },
    },
    { playerId: "sam", isAdmin: false, name: "Sam" },
  ],
  mergeCandidates: [],
  mergeRules: { clues: [], flagAt: 60, lookAt: 45, conditions: [] },
};
const rows = readPlayerRows(report, now);

function names(found: typeof rows): string[] {
  return found.map(({ name }) => name);
}

describe("the players table", () => {
  it("shows only rows that pass every filter", () => {
    const filters = { ...noFilters, connection: "connected", search: "203.0" } as const;

    expect(names(filterRows(rows, filters, now))).toEqual(["Frank"]);
    expect(filterRows(rows, { ...filters, account: "Standard" }, now)).toEqual([]);
  });

  it("sorts by a column, either way", () => {
    expect(names(sortRows(rows, { column: "name", isDescending: true }))).toEqual(["Sam", "Frank"]);
    expect(names(sortRows(rows, { column: "lastSeen", isDescending: true }))).toEqual([
      "Frank",
      "Sam",
    ]);
  });
});
