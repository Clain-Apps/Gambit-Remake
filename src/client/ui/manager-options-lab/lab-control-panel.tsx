import { DevPageHeader } from "@/client/ui/dev-dashboard/dev-page-header";
import {
  labLimits,
  type LabEdit,
  type LabState,
} from "@/shared-types/manager-options-lab/lab-messages";
import { FighterControls } from "./fighter-controls";
import { ManagerControls } from "./manager-controls";
import { NumberField } from "./number-field";
import { PeopleForHireControls } from "./people-for-hire-controls";
import styles from "./manager-options-lab.module.scss";

export function LabControlPanel({
  labState,
  onRestart,
  onSetInstant,
  onEdit,
}: {
  labState: LabState;
  onRestart(opponentCount: number): void;
  onSetInstant(isInstant: boolean): void;
  onEdit(edit: LabEdit): void;
}) {
  const { isInstant, weekNumber, weekStage, lastFight, managers, lawsuits } = labState;
  const [fewestOpponents, mostOpponents] = labLimits.opponentCount;

  return (
    <aside className={styles.panel} aria-label="Lab controls">
      <DevPageHeader title="Manager options lab" backTo="/dashboard" />

      <fieldset>
        <legend>Game</legend>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={isInstant}
            onChange={(event) => onSetInstant(event.target.checked)}
          />
          Instant: ready goes straight to next week, with the generated fight&apos;s winner
        </label>
        <p>
          Now: {weekStage}. {lastFight ?? "No fight yet."}
        </p>
        <NumberField
          label="Week"
          limit="weekNumber"
          value={weekNumber}
          onChange={(value) => onEdit({ kind: "set-week", weekNumber: value })}
        />
        <label className={styles.field}>
          Opponents (starts a new game)
          <select
            value={managers.length - 1}
            onChange={(event) => onRestart(Number(event.target.value))}
          >
            {Array.from(
              { length: mostOpponents - fewestOpponents + 1 },
              (_, index) => fewestOpponents + index,
            ).map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </select>
        </label>
        <div className={styles.buttons}>
          <button type="button" onClick={() => onRestart(managers.length - 1)}>
            New game
          </button>
          <button type="button" onClick={() => onEdit({ kind: "learn-everything" })}>
            Know everything
          </button>
        </div>
        {weekStage !== "manager-options" && <p>Changes wait for the manager options.</p>}
      </fieldset>

      {managers.map((manager) => (
        <ManagerControls key={manager.id} manager={manager} managers={managers} onEdit={onEdit} />
      ))}

      <PeopleForHireControls labState={labState} onEdit={onEdit} />

      <FighterControls labState={labState} onEdit={onEdit} />

      <fieldset>
        <legend>Lawsuits</legend>
        {lawsuits.length === 0 && <p>None. Add one under a manager.</p>}
        {lawsuits.map(({ id, description }) => (
          <p key={id} className={styles.line}>
            {description}
            <button type="button" onClick={() => onEdit({ kind: "remove-lawsuit", lawsuitId: id })}>
              Remove
            </button>
          </p>
        ))}
      </fieldset>
    </aside>
  );
}
