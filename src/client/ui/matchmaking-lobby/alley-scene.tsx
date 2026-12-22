import { GamePicture } from "@/client/ui/game-picture";
import { useRain } from "@/client/ui/pre-game-look/rain/use-rain";
import { describeAlleyRain } from "./alley-rain-scene";
import styles from "./alley-scene.module.scss";
import { alleyPicture, bouncerPicture } from "./lobby-pictures";

// The alley behind the lobby. The bouncer is placed on the artwork rather than on the screen, so he
// stays beside the door however the artwork is cropped. The
// nearest rain falls in front of him, and the rest behind.
export function AlleyScene() {
  const { canvasReference, nearCanvasReference } = useRain(describeAlleyRain);

  return (
    <div className={styles.alleyScene} aria-hidden="true">
      <GamePicture image={alleyPicture} className={styles.surroundings} />
      <div className={styles.artwork}>
        <GamePicture image={alleyPicture} className={styles.alley} />
        <canvas ref={canvasReference} className={styles.rain} />
        <GamePicture image={bouncerPicture} className={styles.bouncer} />
        <canvas ref={nearCanvasReference} className={styles.rain} />
      </div>
    </div>
  );
}
