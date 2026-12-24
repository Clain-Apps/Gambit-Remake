import type { FightCondition, FightEntrant } from "@/fight-simulation/fight-state";
import { conditionLabels, drawnAsLabels, statNames, type DrawnAs } from "./contenders";
import styles from "./fight-lab.module.scss";

const conditionNames = Object.keys(conditionLabels) as (keyof FightCondition)[];

export function ContenderEditor({
  contender,
  index,
  drawnAs,
  onChange,
  onDrawAs,
  onRemove,
}: {
  contender: FightEntrant;
  index: number;
  drawnAs: DrawnAs;
  onChange(contender: FightEntrant): void;
  onDrawAs(drawnAs: DrawnAs): void;
  onRemove(): void;
}) {
  const { name, stats, condition } = contender;
  return (
    <fieldset className={styles.contender}>
      <legend>Fighter {index + 1}</legend>
      <div className={styles.contenderName}>
        <input
          aria-label="Name"
          value={name}
          maxLength={24}
          onChange={({ target }) => onChange({ ...contender, name: target.value })}
        />
        <button type="button" onClick={onRemove}>
          Remove
        </button>
      </div>
      {statNames.map((statName) => (
        <label key={statName} className={styles.stat}>
          <span>{statName}</span>
          <input
            type="range"
            min={0}
            max={12}
            value={stats[statName]}
            onChange={({ target }) =>
              onChange({ ...contender, stats: { ...stats, [statName]: Number(target.value) } })
            }
          />
          <output>{stats[statName]}</output>
        </label>
      ))}
      <div className={styles.conditions}>
        {conditionNames.map((conditionName) => (
          <button
            key={conditionName}
            type="button"
            aria-pressed={condition[conditionName]}
            onClick={() =>
              onChange({
                ...contender,
                condition: { ...condition, [conditionName]: !condition[conditionName] },
              })
            }
          >
            {conditionLabels[conditionName]}
          </button>
        ))}
      </div>
      <label className={styles.drawnAs}>
        Drawn as
        <select value={drawnAs} onChange={({ target }) => onDrawAs(target.value as DrawnAs)}>
          {Object.entries(drawnAsLabels).map(([name, label]) => (
            <option key={name} value={name}>
              {label}
            </option>
          ))}
        </select>
      </label>
    </fieldset>
  );
}
