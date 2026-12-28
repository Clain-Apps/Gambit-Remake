import type { ReactNode } from "react";
import styles from "./fighter-model-lab.module.scss";

// One card of a grid to pick from.
export function LabChoice({
  group,
  isChosen,
  onChoose,
  children,
}: {
  group: string;
  isChosen: boolean;
  onChoose(): void;
  children: ReactNode;
}) {
  return (
    <label className={styles.choice}>
      <input type="radio" name={group} checked={isChosen} onChange={onChoose} />
      {children}
    </label>
  );
}
