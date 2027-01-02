import { noFilters, presets, type RowFilters, type Sort } from "./player-rows";
import styles from "./player-connections-lab.module.scss";

type Choice = Exclude<keyof RowFilters, "search" | "deviceKind">;

const choices: { filter: Choice; label: string; values: RowFilters[Choice][] }[] = [
  { filter: "connection", label: "Connection", values: ["any", "connected", "in a game", "away"] },
  { filter: "account", label: "Account", values: ["any", "Admin", "Standard", "Anonymous"] },
  { filter: "passkeys", label: "Passkeys", values: ["any", "none", "one", "several"] },
  { filter: "devices", label: "Devices", values: ["any", "one", "several"] },
  { filter: "games", label: "Games finished", values: ["any", "none", "some"] },
  { filter: "seenWithin", label: "Seen in the last", values: ["any", "day", "week", "month"] },
  { filter: "merge", label: "Same person?", values: ["any", "worth a look", "potential merge"] },
];

// The preset buttons, and the filters they set.
export function PlayerTableFilters({
  filters,
  sort,
  deviceKinds,
  onChange,
}: {
  filters: RowFilters;
  sort: Sort;
  deviceKinds: string[];
  onChange(filters: RowFilters, sort: Sort): void;
}) {
  return (
    <>
      <div className={styles.presets} role="group" aria-label="Presets">
        {presets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            aria-pressed={isShowing(preset)}
            onClick={() => onChange(preset.filters, preset.sort)}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <div className={styles.filters}>
        <label>
          Search name, ID or IP
          <input
            type="search"
            value={filters.search}
            onChange={({ target }) => onChange({ ...filters, search: target.value }, sort)}
          />
        </label>
        {choices.map(({ filter, label, values }) => (
          <label key={filter}>
            {label}
            <select
              value={filters[filter]}
              // The value is one of the options listed just below.
              onChange={({ target }) =>
                onChange({ ...filters, [filter]: target.value as RowFilters[Choice] }, sort)
              }
            >
              {values.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Device
          <select
            value={filters.deviceKind}
            onChange={({ target }) => onChange({ ...filters, deviceKind: target.value }, sort)}
          >
            {["any", ...deviceKinds].map((kind) => (
              <option key={kind}>{kind}</option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => onChange(noFilters, sort)}>
          Clear filters
        </button>
      </div>
    </>
  );

  function isShowing(preset: (typeof presets)[number]): boolean {
    const keys = Object.keys(noFilters) as (keyof RowFilters)[];
    return (
      keys.every((key) => preset.filters[key] === filters[key]) &&
      preset.sort.column === sort.column &&
      preset.sort.isDescending === sort.isDescending
    );
  }
}
