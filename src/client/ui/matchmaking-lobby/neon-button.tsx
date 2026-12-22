import type { ComponentProps } from "react";
import styles from "./lobby-buttons.module.scss";

// A neon sign to press. Pink is for the one main thing to do on the screen, and blue for the rest.
export function NeonButton({
  colour,
  className = "",
  children,
  ...buttonProperties
}: ComponentProps<"button"> & { colour: "pink" | "blue" }) {
  return (
    <button
      type="button"
      {...buttonProperties}
      data-colour={colour}
      className={`${styles.neonButton} ${className}`}
    >
      <span className={styles.neonTube} aria-hidden="true" />
      {children}
    </button>
  );
}
