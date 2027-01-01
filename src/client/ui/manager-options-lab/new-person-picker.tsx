import { useState } from "react";
import type { Profession } from "@/shared-types/game/employee";
import { labLimits } from "@/shared-types/manager-options-lab/lab-messages";
import styles from "./manager-options-lab.module.scss";

const professions: Profession[] = [
  "Lawyer",
  "Thug",
  "Drug Dealer",
  "Talent Scout",
  "Private Agent",
  "Hitman",
  "Promoter",
  "Trainer",
];

// Chooses a profession and a skill, and adds somebody new of that kind.
export function NewPersonPicker({
  label,
  onAdd,
}: {
  label: string;
  onAdd(profession: Profession, skill: number): void;
}) {
  const [profession, setProfession] = useState<Profession>("Lawyer");
  const [skill, setSkill] = useState<number>(labLimits.employeeSkill[1]);

  return (
    <div className={styles.buttons}>
      <select
        aria-label={`${label}: profession`}
        value={profession}
        onChange={(event) =>
          setProfession(professions.find((choice) => choice === event.target.value) ?? profession)
        }
      >
        {professions.map((choice) => (
          <option key={choice}>{choice}</option>
        ))}
      </select>
      <select
        aria-label={`${label}: skill`}
        value={skill}
        onChange={(event) => setSkill(Number(event.target.value))}
      >
        {[1, 2, 3].map((choice) => (
          <option key={choice} value={choice}>
            Skill {choice}
          </option>
        ))}
      </select>
      <button type="button" onClick={() => onAdd(profession, skill)}>
        {label}
      </button>
    </div>
  );
}
