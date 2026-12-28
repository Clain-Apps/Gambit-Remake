import type { LabEdit, LabState } from "@/shared-types/manager-options-lab/lab-messages";
import { NewPersonPicker } from "./new-person-picker";
import styles from "./manager-options-lab.module.scss";

export function PeopleForHireControls({
  labState: { jobSeekers },
  onEdit,
}: {
  labState: LabState;
  onEdit(edit: LabEdit): void;
}) {
  return (
    <details className={styles.group}>
      <summary>Looking for work ({jobSeekers.length})</summary>
      {jobSeekers.map(({ id, name, description }) => (
        <p key={id} className={styles.line}>
          {name}: {description}
          <button
            type="button"
            onClick={() => onEdit({ kind: "remove-job-seeker", jobSeekerId: id })}
          >
            Remove
          </button>
        </p>
      ))}
      <NewPersonPicker
        label="Add job seeker"
        onAdd={(profession, skill) => onEdit({ kind: "add-job-seeker", profession, skill })}
      />
      <button
        type="button"
        onClick={() => onEdit({ kind: "add-job-seeker", profession: "Fighter", skill: 1 })}
      >
        Add a free fighter
      </button>
    </details>
  );
}
