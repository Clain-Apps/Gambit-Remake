import { GamePicture } from "@/client/ui/game-picture";
import styles from "./alley-scene.module.scss";
import { alleyPicture, bouncerPicture } from "./lobby-pictures";

// The alley behind the lobby. The bouncer is placed on the artwork rather than on the screen, so he
// stays beside the door however the artwork is cropped.
export function AlleyScene() {
  return (
    <div className={styles.alleyScene} aria-hidden="true">
      <GamePicture image={alleyPicture} className={styles.surroundings} />
      <div className={styles.artwork}>
        <GamePicture image={alleyPicture} className={styles.alley} />
        <GamePicture image={bouncerPicture} className={styles.bouncer} />
      </div>
    </div>
  );
}
