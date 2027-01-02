import { Fragment, useState } from "react";
import type { ConnectionsReport } from "@/shared-types/player-connections-lab/lab-messages";
import { LabPlayerDetails } from "./lab-player-details";
import { PlayerTableFilters } from "./player-table-filters";
import {
  filterRows,
  presets,
  readPlayerRows,
  sortRows,
  type PlayerRow,
  type SortColumn,
} from "./player-rows";
import styles from "./player-connections-lab.module.scss";

const columns: { column: SortColumn; label: string; read(row: PlayerRow): string | number }[] = [
  { column: "name", label: "Name", read: (row) => row.name },
  { column: "connection", label: "Connection", read: (row) => row.connection },
  { column: "account", label: "Account", read: (row) => row.account },
  { column: "passkeyCount", label: "Passkeys", read: (row) => row.passkeyCount },
  { column: "deviceCount", label: "Devices", read: (row) => row.deviceCount },
  { column: "gamesFinished", label: "Games", read: (row) => row.gamesFinished },
  { column: "lastSeen", label: "Last seen", read: readLastSeen },
  {
    column: "mergeScore",
    label: "Same person?",
    read: (row) => (row.merge === "none" ? "—" : `${row.merge} (${row.mergeScore})`),
  },
];

// A row for each player. A heading sorts by its column, and a name opens everything about them.
export function PlayersTable({ report, now }: { report: ConnectionsReport; now: number }) {
  const [{ filters, sort }, setView] = useState(presets[0]);
  const [openPlayerId, setOpenPlayerId] = useState<string>();

  const rows = readPlayerRows(report, now);
  const shown = sortRows(filterRows(rows, filters, now), sort);

  return (
    <>
      <PlayerTableFilters
        filters={filters}
        sort={sort}
        deviceKinds={[...new Set(rows.flatMap((row) => row.deviceKinds))].toSorted()}
        onChange={(newFilters, newSort) =>
          setView({ label: "", filters: newFilters, sort: newSort })
        }
      />
      <p role="status">
        {shown.length} of {rows.length} players
      </p>
      <div className={styles.tableFrame}>
        <table className={styles.playersTable}>
          <thead>
            <tr>
              {columns.map(({ column, label }) => (
                <th
                  key={column}
                  scope="col"
                  aria-sort={
                    sort.column !== column
                      ? undefined
                      : sort.isDescending
                        ? "descending"
                        : "ascending"
                  }
                >
                  <button
                    type="button"
                    onClick={() =>
                      setView({
                        label: "",
                        filters,
                        sort: {
                          column,
                          isDescending: sort.column === column && !sort.isDescending,
                        },
                      })
                    }
                  >
                    {label}
                    {sort.column === column && (sort.isDescending ? " ▼" : " ▲")}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => {
              const { playerId } = row.player;
              const isOpen = openPlayerId === playerId;
              return (
                <Fragment key={playerId}>
                  <tr>
                    {columns.map(({ column, read }) => (
                      <td key={column}>
                        {column === "name" ? (
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setOpenPlayerId(isOpen ? undefined : playerId)}
                          >
                            {isOpen ? "▾" : "▸"} {read(row)}
                          </button>
                        ) : (
                          read(row)
                        )}
                      </td>
                    ))}
                  </tr>
                  {isOpen && (
                    <tr>
                      <td colSpan={columns.length}>
                        <LabPlayerDetails player={row.player} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function readLastSeen({ connection, lastSeen }: PlayerRow): string {
  if (connection !== "away") return "Now";
  if (Number.isNaN(lastSeen)) return "—";
  return new Date(lastSeen).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
