import { findFighterLook } from "@/client/ui/in-game/fighter-art/find-fighter-look";
import { MissingArtSymbol } from "@/client/ui/in-game/fighter-art/missing-art-symbol";
import { WholeFighter } from "@/client/ui/in-game/fighter-art/whole-fighter";
import { readFighterSprite } from "@/client/ui/in-game/fighter-generations/read-fighter-sprite";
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
  const look = fighter && findFighterLook(fighter.id, fighter.portrait);
  const missingArt =
    look && place ? readFighterSprite(look, place.frame, place.condition).missingArt : null;

  return (
    <div className={styles.photograph}>
      <GamePicture image={background} className={styles.background} />
      {look && place && (
        <div
          className={styles.fighter}
          data-faces-left={place.facesLeft}
          style={{ left: `${place.centre}%`, top: `${place.top}%`, height: `${place.height}%` }}
        >
          <WholeFighter look={look} frame={place.frame} condition={place.condition} />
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
