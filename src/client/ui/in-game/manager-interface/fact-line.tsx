import type { ReactNode } from "react";
import type { KnownFact } from "@/shared-types/game/fighter";
import styles from "./person-card.module.scss";

// One line of what you know about somebody.
export function FactLine({
  label,
  fact,
  children,
}: {
  label: string;
  fact: KnownFact<unknown> | undefined;
  children: ReactNode;
}) {
  return (
    <div className={styles.factLine}>
      <dt>{label}</dt>
      <dd>
        <FactValue fact={fact}>{children}</FactValue>
      </dd>
    </div>
  );
}

// A missing fact is unknown. A learned zero is shown as a zero, with the week it was seen.
export function FactValue({
  fact,
  children,
}: {
  fact: KnownFact<unknown> | undefined;
  children: ReactNode;
}) {
  if (fact === undefined) {
    return (
      <>
        <span aria-hidden="true">?</span>
        <span className="visually-hidden">unknown</span>
      </>
    );
  }
  return (
    <>
      <span className={styles.factValue}>{children}</span>{" "}
      <span className={styles.factWeek}>
        <span className="visually-hidden">seen in </span>wk {fact.observedInWeek}
      </span>
    </>
  );
}
