import type { ComponentProps } from "react";
import styles from "./lobby-buttons.module.scss";

// A neon tube to press. Pink is for the main thing to do in a game panel, and blue for the rest.
export function NeonButton({
  colour,
  children,
  ...buttonProperties
}: ComponentProps<"button"> & { colour: "pink" | "blue" }) {
  return (
    <button type="button" {...buttonProperties} data-colour={colour} className={styles.neonButton}>
      <span className={styles.neonTube} aria-hidden="true" />
      {children}
    </button>
  );
}
