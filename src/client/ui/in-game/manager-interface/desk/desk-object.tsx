import type { ReactNode } from "react";
import type { GameImage } from "@/client/asset-preloading/game-image";
import { GamePicture } from "@/client/ui/game-picture";
import styles from "./desk.module.scss";

// Something on the desk with smaller things to press printed on it. Pressing anywhere else on it
// opens it up to be read, so a near miss never does something the player did not mean.
export function DeskObject({
  image,
  className,
  label,
  onOpen,
  children,
}: {
  image: GameImage;
  className: string;
  label: string;
  onOpen(): void;
  children: ReactNode;
}) {
  return (
    <div className={`${styles.deskObject} ${className}`}>
      <button type="button" className={styles.openObject} aria-label={label} onClick={onOpen}>
        <GamePicture image={image} className={styles.objectArt} />
      </button>
      {children}
    </div>
  );
}
