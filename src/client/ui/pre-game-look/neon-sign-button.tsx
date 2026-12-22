import type { ComponentProps } from "react";
import type { GameImage } from "@/client/asset-preloading/game-image";
import { GamePicture } from "@/client/ui/game-picture";
import styles from "./neon-sign-button.module.scss";

// The main thing to do on a screen, as a neon sign. The picture has the words on it.
export function NeonSignButton({
  sign,
  words,
  ...buttonProperties
}: Omit<ComponentProps<"button">, "className" | "children"> & { sign: GameImage; words: string }) {
  return (
    <button type="button" {...buttonProperties} className={styles.neonSignButton}>
      <GamePicture image={sign} alt={words} className={styles.sign} fallback={words} />
      <span className={styles.shimmer} aria-hidden="true" />
    </button>
  );
}
