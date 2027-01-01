import { useState } from "react";
import type { LabEdit, LabState } from "@/shared-types/manager-options-lab/lab-messages";
import { NumberField } from "./number-field";
import styles from "./manager-options-lab.module.scss";

const numbers = [
  ["strength", "Strength"],
  ["fitness", "Fitness"],
  ["intelligence", "Intelligence"],
  ["aggression", "Aggression"],
  ["skill", "Skill"],
  ["publicity", "Publicity"],
  ["exhaustion", "Exhaustion"],
  ["weeksInjured", "Weeks injured"],
  ["contractWeeks", "Weeks left"],
] as const;

export function FighterControls({
  labState: { fighters, managers },
  onEdit,
}: {
  labState: LabState;
  onEdit(edit: LabEdit): void;
}) {
  const [chosenId, setChosenId] = useState<string>();
  const fighter = fighters.find(({ id }) => id === chosenId) ?? fighters[0];
  if (fighter === undefined) return null;
  const fighterId = fighter.id;

  function describe({ name, managerId, isDead, isFighting }: LabState["fighters"][number]): string {
    const manager = managers.find(({ id }) => id === managerId);
    const notes = [
      manager && (manager.isControlled ? "yours" : manager.name),
      isFighting && "fighting",
      isDead && "dead",
    ].filter(Boolean);
    return notes.length === 0 ? name : `${name} (${notes.join(", ")})`;
  }

  return (
    <details className={styles.group} open>
      <summary>Fighters</summary>
      <label className={styles.field}>
        Fighter
        <select value={fighterId} onChange={(event) => setChosenId(event.target.value)}>
          {fighters.map((choice) => (
            <option key={choice.id} value={choice.id}>
              {describe(choice)}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.field}>
        Manager
        <select
          value={fighter.managerId ?? ""}
          disabled={fighter.isDead}
          onChange={(event) =>
            onEdit({
              kind: "set-fighter-manager",
              fighterId,
              managerId: event.target.value || null,
            })
          }
        >
          <option value="">Nobody</option>
          {managers.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={fighter.isFighting}
          disabled={fighter.isDead}
          onChange={(event) =>
            onEdit({ kind: "set-fighting", fighterId, isFighting: event.target.checked })
          }
        />
        In this week&apos;s fight
      </label>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={fighter.isDead}
          onChange={(event) =>
            onEdit({ kind: "set-fighter-dead", fighterId, isDead: event.target.checked })
          }
        />
        Dead
      </label>
      <div className={styles.fields} key={fighterId}>
        {numbers.map(([field, label]) => (
          <NumberField
            key={field}
            label={label}
            limit={field}
            value={fighter[field]}
            onChange={(value) => onEdit({ kind: "set-fighter", fighterId, field, value })}
          />
        ))}
      </div>
    </details>
  );
}
