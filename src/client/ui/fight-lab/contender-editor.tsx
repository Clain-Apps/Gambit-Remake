import { GamePicture } from "@/client/ui/game-picture";
import { fighterBodies } from "@/client/ui/in-game/fighter-art/fighter-pictures";
import type { FightCondition, FightEntrant } from "@/fight-simulation/fight-state";
import { choosePortraitForStats } from "@/shared-game-rules/fighter-physique";
import { conditionLabels, statNames } from "./contenders";
import styles from "./fight-lab.module.scss";

const conditionNames = Object.keys(conditionLabels) as (keyof FightCondition)[];

export function ContenderEditor({
  contender,
  index,
  onChange,
  onRemove,
}: {
  contender: FightEntrant;
  index: number;
  onChange(contender: FightEntrant): void;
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
      <GamePicture
        image={fighterBodies[choosePortraitForStats(stats)].guard}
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
