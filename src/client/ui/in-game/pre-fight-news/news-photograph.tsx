import { findFighterPortrait } from "@/client/ui/in-game/fighter-art/find-fighter-portrait";
import { fighterBodies } from "@/client/ui/in-game/fighter-art/fighter-pictures";
import { MissingArtSymbol } from "@/client/ui/in-game/fighter-art/missing-art-symbol";
import { describeMissingArt } from "@/client/ui/in-game/fighter-art/painted-poses";
import { GamePicture } from "@/client/ui/game-picture";
import type { FighterIdentity } from "@/shared-types/game/fighter";
import type { NewsEvent } from "@/shared-types/game/newspaper";
import styles from "./news-photograph.module.scss";
import { newsScenes } from "./news-scenes";

// The scene, then the fighter it happened to, then the guard who stepped in front.
export function NewsPhotograph({
  event,
  fighter,
}: {
  event: NewsEvent;
  fighter: FighterIdentity | null;
}) {
  const { background, fighter: place, guard } = newsScenes[event];
  const portrait = fighter && findFighterPortrait(fighter.id, fighter.portrait);
  const missingArt = portrait && place ? describeMissingArt(portrait, place.frame) : null;

  return (
    <div className={styles.photograph}>
      <GamePicture image={background} className={styles.background} />
      {portrait && place && (
        <div
          className={styles.fighter}
          data-faces-left={place.facesLeft}
          style={{ left: `${place.centre}%`, top: `${place.top}%`, height: `${place.height}%` }}
        >
          <GamePicture image={fighterBodies[portrait][place.frame]} />
        </div>
      )}
      {guard && (
        <div className={styles.guard} style={{ width: `${guard.width}%` }}>
          <GamePicture image={guard.picture} />
        </div>
      )}
      {missingArt !== null && (
        <div className={styles.missingArt}>
          <MissingArtSymbol missingArt={missingArt} />
        </div>
      )}
    </div>
  );
}
