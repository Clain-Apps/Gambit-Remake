import { useState } from "react";
import type { Profession } from "@/shared-types/game/employee";
import type { Crime } from "@/shared-types/game/manager-office";
import type { LabEdit, LabManager } from "@/shared-types/manager-options-lab/lab-messages";
import { NumberField } from "./number-field";
import { NewPersonPicker } from "./new-person-picker";
import styles from "./manager-options-lab.module.scss";

const crimes: Crime[] = [
  "assault-fighter",
  "dope-fighter",
  "poison-fighter",
  "murder-fighter",
  "sell-drugs",
];

export function ManagerControls({
  manager,
  managers,
  onEdit,
}: {
  manager: LabManager;
  managers: LabManager[];
  onEdit(edit: LabEdit): void;
}) {
  const { id: managerId, name, isControlled, employees, evidenceCount } = manager;
  const others = managers.filter(({ id }) => id !== managerId);
  const [chosenOtherId, setChosenOtherId] = useState<string>();
  const [crime, setCrime] = useState<Crime>("assault-fighter");
  const otherId = others.find(({ id }) => id === chosenOtherId)?.id ?? others[0]?.id;

  const numbers = [
    ["money", "Money"],
    ["actionPoints", "Time"],
    ["weeksInJail", "Weeks in jail"],
    ["loanDebt", "Loan debt"],
    ["loanWeeksOverdue", "Weeks overdue"],
  ] as const;

  return (
    <details className={styles.group} open={isControlled}>
      <summary>{isControlled ? "You" : name}</summary>
      <div className={styles.fields}>
        {numbers.map(([field, label]) => (
          <NumberField
            key={field}
            label={label}
            limit={field}
            value={manager[field]}
            onChange={(value) => onEdit({ kind: "set-manager", managerId, field, value })}
          />
        ))}
      </div>
      {!isControlled && (
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={manager.hasGivenUp}
            onChange={(event) =>
              onEdit({ kind: "set-given-up", managerId, hasGivenUp: event.target.checked })
            }
          />
          Has given up
        </label>
      )}

      <h3>Staff</h3>
      {employees.map((employee) => (
        <div key={employee.id} className={styles.person}>
          <p className={styles.line}>
            {employee.name}, {employee.profession}
            <button
              type="button"
              onClick={() =>
                onEdit({ kind: "remove-employee", managerId, employeeId: employee.id })
              }
            >
              Remove
            </button>
          </p>
          <div className={styles.fields}>
            {(
              [
                ["skill", "Skill"],
                ["contractWeeks", "Weeks left"],
                ["weeklyPay", "Pay"],
              ] as const
            ).map(([field, label]) => (
              <NumberField
                key={field}
                label={label}
                limit={field}
                value={employee[field]}
                onChange={(value) =>
                  onEdit({
                    kind: "set-employee",
                    managerId,
                    employeeId: employee.id,
                    field,
                    value,
                  })
                }
              />
            ))}
          </div>
        </div>
      ))}
      <NewPersonPicker
        label="Add to staff"
        onAdd={(profession: Profession, skill) =>
          onEdit({ kind: "add-employee", managerId, profession, skill })
        }
      />

      <h3>Court</h3>
      <p>Holds {evidenceCount} pieces of evidence.</p>
      <label className={styles.field}>
        Against
        <select value={otherId} onChange={(event) => setChosenOtherId(event.target.value)}>
          {others.map((other) => (
            <option key={other.id} value={other.id}>
              {other.name}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.field}>
        Crime
        <select
          value={crime}
          onChange={(event) =>
            setCrime(crimes.find((choice) => choice === event.target.value) ?? crime)
          }
        >
          {crimes.map((choice) => (
            <option key={choice}>{choice}</option>
          ))}
        </select>
      </label>
      {otherId !== undefined && (
        <div className={styles.buttons}>
          <button
            type="button"
            onClick={() =>
              onEdit({ kind: "add-evidence", holderId: managerId, accusedId: otherId, crime })
            }
          >
            Give evidence
          </button>
          {[0, 2].map((weeksUntilTrial) => (
            <button
              key={weeksUntilTrial}
              type="button"
              onClick={() =>
                onEdit({
                  kind: "add-lawsuit",
                  prosecutorId: managerId,
                  accusedId: otherId,
                  weeksUntilTrial,
                })
              }
            >
              {weeksUntilTrial === 0 ? "Sue, trial this week" : "Sue, trial in 2 weeks"}
            </button>
          ))}
        </div>
      )}
    </details>
  );
}
