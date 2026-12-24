import type { ComponentProps } from "react";
import styles from "./lobby-buttons.module.scss";

// The way back out, next to a neon button or alone on its panel.
export function OutlineButton({
  isAlone,
  ...buttonProperties
}: Omit<ComponentProps<"button">, "className"> & { isAlone?: boolean }) {
  return (
    <button
      type="button"
      {...buttonProperties}
      className={styles.outlineButton}
      data-alone={isAlone || undefined}
    />
  );
}
