import { WholeFighter } from "@/client/ui/in-game/fighter-art/whole-fighter";
import type { FightCondition } from "@/fight-simulation/fight-state";
import {
  conditionLabels,
  contenderModels,
  lookOfContender,
  statNames,
  type Contender,
  type ContenderModel,
} from "./contenders";
import styles from "./fight-lab.module.scss";

const conditionNames = Object.keys(conditionLabels) as (keyof FightCondition)[];

export function ContenderEditor({
  contender,
  index,
  onChange,
  onRemove,
}: {
  contender: Contender;
  index: number;
  onChange(contender: Contender): void;
  onRemove(): void;
}) {
  const { name, model, stats, condition } = contender;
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
      <select
        aria-label="Fighter model"
        value={model}
        onChange={({ target }) =>
          // Every option is one of the models.
          onChange({ ...contender, model: target.value as ContenderModel })
        }
      >
        {contenderModels.map((choice) => (
          <option key={choice} value={choice}>
            {nameModel(choice)}
          </option>
        ))}
      </select>
      <WholeFighter
        look={lookOfContender(contender)}
        frame="stand-tall"
        className={styles.physique}
      />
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
      <label className={styles.stat}>
        <span>exhaustion</span>
        <input
          type="range"
          min={0}
          max={100}
          value={contender.exhaustion}
          onChange={({ target }) => onChange({ ...contender, exhaustion: Number(target.value) })}
        />
        <output>{contender.exhaustion}</output>
      </label>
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
    </fieldset>
  );
}

function nameModel(model: ContenderModel): string {
  const words = model.replaceAll("-", " ");
  return words[0].toUpperCase() + words.slice(1);
}
