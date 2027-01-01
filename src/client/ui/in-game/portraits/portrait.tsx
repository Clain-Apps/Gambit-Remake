import { GamePicture } from "@/client/ui/game-picture";
import { FighterPortrait } from "@/client/ui/in-game/fighter-art/fighter-portrait";
import type { AnyPortrait } from "@/shared-types/game/portrait";
import { readBlenderCharacter } from "@/client/ui/in-game/fighter-generations/model-3d/model-files";
import { fighterPortraitPictures, portraitPictures } from "./portrait-pictures";
import styles from "./portrait.module.scss";

// Somebody's face, always square. A saved Blender fighter is pictured from the waist up, fists raised.
// The name is written beside it, so a screen reader skips it. Without a picture, they are their initials.
export function Portrait({
  portrait,
  name,
  className = "",
}: {
  portrait: AnyPortrait | null;
  name: string;
  className?: string;
}) {
  if (portrait !== null && typeof portrait === "object") {
    const drawnByTheGame = <FighterPortrait look={portrait} className={styles.picture} />;
    const isPosed = portrait.generation === "blender-model";
    return (
      <span
        className={`${styles.portrait} ${className}`}
        data-posed={isPosed || undefined}
        aria-hidden="true"
      >
        {isPosed ? (
          <GamePicture
            image={fighterPortraitPictures[readBlenderCharacter(portrait)]}
            className={styles.picture}
            fallback={drawnByTheGame}
          />
        ) : (
          drawnByTheGame
        )}
      </span>
    );
  }
  // A page left open since an older version of the game may not have every picture.
  const picture = portrait === null ? undefined : portraitPictures[portrait];
  const initials = <span className={styles.initials}>{readInitials(name)}</span>;

  return (
    <span className={`${styles.portrait} ${className}`} aria-hidden="true">
      {picture === undefined ? (
        initials
      ) : (
        <GamePicture image={picture} className={styles.picture} fallback={initials} />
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
