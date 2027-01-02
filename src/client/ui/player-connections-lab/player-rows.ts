import type {
  ConnectionsReport,
  LabPlayer,
} from "@/shared-types/player-connections-lab/lab-messages";

// One player as the table shows, filters and sorts them.
export type PlayerRow = {
  player: LabPlayer;
  name: string;
  connection: "in a game" | "connected" | "away";
  account: "Admin" | "Standard" | "Anonymous";
  passkeyCount: number;
  deviceCount: number;
  deviceKinds: string[];
  gamesFinished: number;
  // Milliseconds. Now, for somebody connected.
  lastSeen: number;
  ipAddresses: string[];
  // The highest score of any pair they are in, and 0 for none.
  mergeScore: number;
  merge: "potential merge" | "worth a look" | "none";
};

export type RowFilters = {
  search: string;
  connection: "any" | "connected" | "in a game" | "away";
  account: "any" | PlayerRow["account"];
  deviceKind: string;
  passkeys: "any" | "none" | "one" | "several";
  devices: "any" | "one" | "several";
  games: "any" | "none" | "some";
  seenWithin: "any" | "day" | "week" | "month";
  merge: "any" | "worth a look" | "potential merge";
};

export type SortColumn =
  | "name"
  | "connection"
  | "account"
  | "passkeyCount"
  | "deviceCount"
  | "gamesFinished"
  | "lastSeen"
  | "mergeScore";

export type Sort = { column: SortColumn; isDescending: boolean };

export const noFilters: RowFilters = {
  search: "",
  connection: "any",
  account: "any",
  deviceKind: "any",
  passkeys: "any",
  devices: "any",
  games: "any",
  seenWithin: "any",
  merge: "any",
};

const latestFirst: Sort = { column: "lastSeen", isDescending: true };

// Each sets every filter and the order, so that one press always shows the same thing.
export const presets: { label: string; filters: RowFilters; sort: Sort }[] = [
  { label: "Everybody", filters: noFilters, sort: latestFirst },
  {
    label: "Connected now",
    filters: { ...noFilters, connection: "connected" },
    sort: latestFirst,
  },
  {
    label: "In a game",
    filters: { ...noFilters, connection: "in a game" },
    sort: { column: "name", isDescending: false },
  },
  { label: "No passkey", filters: { ...noFilters, account: "Anonymous" }, sort: latestFirst },
  {
    label: "Only one passkey",
    filters: { ...noFilters, passkeys: "one" },
    sort: latestFirst,
  },
  {
    label: "Several devices",
    filters: { ...noFilters, devices: "several" },
    sort: { column: "deviceCount", isDescending: true },
  },
  {
    label: "Possible merges",
    filters: { ...noFilters, merge: "worth a look" },
    sort: { column: "mergeScore", isDescending: true },
  },
  {
    label: "New today",
    filters: { ...noFilters, games: "none", seenWithin: "day" },
    sort: latestFirst,
  },
];

export function readPlayerRows(report: ConnectionsReport, now: number): PlayerRow[] {
  return report.players.map((player) => {
    const { playerId, name, connection, record } = player;
    const pairs = report.mergeCandidates.filter(({ playerIds }) => playerIds.includes(playerId));
    const devices = record?.devices ?? [];
    const descriptions = [
      ...devices.map(({ description }) => description),
      ...(connection ? [connection.device] : []),
    ];
    const addresses = [
      ...(connection ? [connection.ipAddress] : []),
      ...devices.flatMap(({ ipAddress }) => ipAddress ?? []),
    ];
    return {
      player,
      name: name ?? "No name yet",
      connection: !connection ? "away" : connection.isInGame ? "in a game" : "connected",
      account: player.isAdmin
        ? "Admin"
        : record && record.passkeys.length > 0
          ? "Standard"
          : "Anonymous",
      passkeyCount: record?.passkeys.length ?? 0,
      deviceCount: devices.length || (connection ? 1 : 0),
      // The part before the browser, such as "Windows computer".
      deviceKinds: [...new Set(descriptions.map((description) => description.split(" · ")[0]))],
      gamesFinished: record?.gamesFinished ?? 0,
      lastSeen: connection ? now : Date.parse(record?.lastSeenAt ?? ""),
      ipAddresses: [...new Set(addresses)],
      mergeScore: Math.max(0, ...pairs.map(({ score }) => score)),
      merge: pairs.some(({ isFlagged }) => isFlagged)
        ? "potential merge"
        : pairs.length > 0
          ? "worth a look"
          : "none",
    };
  });
}

const dayMilliseconds = 24 * 60 * 60 * 1000;
const seenWithinDays = { day: 1, week: 7, month: 30 };

export function filterRows(rows: PlayerRow[], filters: RowFilters, now: number): PlayerRow[] {
  const search = filters.search.trim().toLowerCase();

  return rows.filter((row) => {
    if (search !== "") {
      const searched = [row.name, row.player.playerId, ...row.ipAddresses];
      if (!searched.some((text) => text.toLowerCase().includes(search))) return false;
    }
    if (filters.connection === "connected" && row.connection === "away") return false;
    if (filters.connection === "in a game" && row.connection !== "in a game") return false;
    if (filters.connection === "away" && row.connection !== "away") return false;
    if (filters.account !== "any" && row.account !== filters.account) return false;
    if (filters.deviceKind !== "any" && !row.deviceKinds.includes(filters.deviceKind)) return false;
    if (!matchesCount(row.passkeyCount, filters.passkeys)) return false;
    if (!matchesCount(row.deviceCount, filters.devices)) return false;
    if (filters.games === "none" && row.gamesFinished > 0) return false;
    if (filters.games === "some" && row.gamesFinished === 0) return false;
    if (filters.seenWithin !== "any") {
      const earliest = now - seenWithinDays[filters.seenWithin] * dayMilliseconds;
      // Somebody never written down has no time, and is left out.
      if (!(row.lastSeen >= earliest)) return false;
    }
    // "Worth a look" takes in the likelier ones too.
    if (filters.merge === "worth a look" && row.merge === "none") return false;
    if (filters.merge === "potential merge" && row.merge !== "potential merge") return false;
    return true;
  });

  function matchesCount(count: number, wanted: RowFilters["passkeys"]): boolean {
    if (wanted === "none") return count === 0;
    if (wanted === "one") return count === 1;
    if (wanted === "several") return count > 1;
    return true;
  }
}

export function sortRows(rows: PlayerRow[], { column, isDescending }: Sort): PlayerRow[] {
  const direction = isDescending ? -1 : 1;
  return rows.toSorted((first, second) => {
    const one = first[column];
    const other = second[column];
    const order =
      typeof one === "string"
        ? one.localeCompare(String(other))
        : // A missing time sorts as the earliest.
          (one || 0) - (Number(other) || 0);
    return order * direction || first.name.localeCompare(second.name);
  });
}
