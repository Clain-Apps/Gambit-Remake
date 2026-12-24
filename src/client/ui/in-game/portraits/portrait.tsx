import { GamePicture } from "@/client/ui/game-picture";
import { isAnyBodyPortrait } from "@/shared-game-rules/fighter-physique";
import type { PortraitName } from "@/shared-types/game/portrait";
import { portraitPictures } from "./portrait-pictures";
import styles from "./portrait.module.scss";

// Somebody's face, always square. The name is written beside it, so a screen reader skips it. Without
// a picture, they are their initials.
export function Portrait({
  portrait,
  name,
  className = "",
}: {
  portrait: PortraitName | null;
  name: string;
  className?: string;
}) {
  // A page left open since an older version of the game may not have every picture.
  const picture = portrait === null ? undefined : portraitPictures[portrait];
  const initials = <span className={styles.initials}>{readInitials(name)}</span>;

  return (
    <span className={`${styles.portrait} ${className}`} aria-hidden="true">
      {picture === undefined ? (
        initials
      ) : (
        <GamePicture
          image={picture}
          className={isAnyBodyPortrait(portrait) ? styles.wholeHead : styles.picture}
          fallback={initials}
        />
      )}
    </span>
  );
}

function readInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter((word) => word !== "")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
