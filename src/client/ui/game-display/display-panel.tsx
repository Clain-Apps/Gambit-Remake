import type { CSSProperties, ReactNode } from "react";
import styles from "./display-panel.module.scss";

// One steel frame on the shared screen, with its name along the top.
export function DisplayPanel({
  title,
  className = "",
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`${styles.panel} ${className}`} aria-label={title}>
      <h2 className={styles.title}>{title}</h2>
      {children}
    </section>
  );
}

// A list that always fits its panel, because nobody can scroll a television. The more rows and
// columns it has, the smaller everything in it is.
export function FittedList({
  numberOfItems,
  columns,
  className = "",
  children,
}: {
  numberOfItems: number;
  columns: number;
  className?: string;
  children: ReactNode;
}) {
  const rows = Math.max(1, Math.ceil(numberOfItems / columns));
  return (
    <ul
      className={`${styles.fittedList} ${className}`}
      style={{ "--columns": columns, "--rows": rows } as CSSProperties}
    >
      {children}
    </ul>
  );
}
