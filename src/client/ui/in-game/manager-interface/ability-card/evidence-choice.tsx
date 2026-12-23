import type { Evidence } from "@/shared-types/game/manager-office";
import styles from "./ability-card.module.scss";

// Which evidence to bring to court. All of it is used up, so nothing is chosen for the player.
export function EvidenceChoice({
  evidence,
  chosenIds,
  isDisabled,
  onChange,
}: {
  evidence: Evidence[];
  chosenIds: string[];
  isDisabled: boolean;
  onChange(chosenIds: string[]): void;
}) {
  return (
    <fieldset className={styles.evidence} disabled={isDisabled}>
      <legend>Evidence to use</legend>
      {evidence.map(({ id, weekNumber, description }) => (
        <label key={id}>
          <input
            type="checkbox"
            checked={chosenIds.includes(id)}
            onChange={(event) =>
              onChange(
                event.target.checked
                  ? [...chosenIds, id]
                  : chosenIds.filter((chosenId) => chosenId !== id),
              )
            }
          />
          <span>
            Week {weekNumber}: {description}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
