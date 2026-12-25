import type { ReactNode } from "react";
import styles from "./missing-art-label.module.scss";

// Goes beside a picture that only stands in for one that has not been painted yet.
export function MissingArtLabel({ children }: { children: ReactNode }) {
  return <span className={styles.label}>{children}</span>;
}
