import type { ReactNode } from "react";
import styles from "./manager-interface.module.scss";

// A missing observation means the fact is unknown. A learned zero is shown as a zero.
export function FactLine({
  label,
  observedInWeek,
  children,
}: {
  label: string;
  observedInWeek: number | undefined;
  children: ReactNode;
}) {
  return (
    <div className={styles.factLine}>
      <dt>{label}</dt>
      {observedInWeek === undefined ? (
        <dd className={styles.unknownFact}>Unknown</dd>
      ) : (
        <>
          <dd className={styles.factValue}>{children}</dd>
          <dd className={styles.factWeek}>seen in week {observedInWeek}</dd>
        </>
      )}
    </div>
  );
}
