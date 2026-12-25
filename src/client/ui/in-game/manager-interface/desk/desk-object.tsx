import type { ReactNode } from "react";
import type { GameImage } from "@/client/asset-preloading/game-image";
import { GamePicture } from "@/client/ui/game-picture";
import { useOffice } from "../office-context";
import type { OfficePage } from "../office-page";
import styles from "./desk.module.scss";

// Something on the desk with smaller things printed on it. Pressing anywhere on it opens it up to be
// read, so a near miss never does something the player did not mean.
export function DeskObject({
  image,
  className,
  label,
  page,
  children,
}: {
  // Leave it out for something that is drawn by its children.
  image?: GameImage;
  className: string;
  label: string;
  page: OfficePage;
  children: ReactNode;
}) {
  const { openPage, openPageNames } = useOffice();

  return (
    <div
      className={`${styles.deskObject} ${className}`}
      data-lifts-to={page.name}
      data-in-hand={openPageNames.includes(page.name) || undefined}
    >
      <button
        type="button"
        className={styles.openObject}
        aria-label={label}
        onClick={() => openPage(page)}
      >
        {image !== undefined && <GamePicture image={image} className={styles.objectArt} />}
      </button>
      {children}
    </div>
  );
}
