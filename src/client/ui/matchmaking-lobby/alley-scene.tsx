import { GamePicture } from "@/client/ui/game-picture";
import { useRain } from "@/client/ui/pre-game-look/rain/use-rain";
import { describeAlleyRain } from "./alley-rain-scene";
import styles from "./alley-scene.module.scss";
import { alleyLampOffPicture, alleyPicture, bouncerPicture } from "./lobby-pictures";
import { poseSize, useLampAndBouncer } from "./use-lamp-and-bouncer";

// The alley behind the lobby. The bouncer is placed on the artwork rather than on the screen, so he
// stays beside the door however the artwork is cropped. The nearest rain falls in front of him, and
// the rest behind.
export function AlleyScene() {
  const { unlitAlleyReference, bouncerReference, hasPoses, scenery } = useLampAndBouncer();
  const { canvasReference, nearCanvasReference } = useRain(describeAlleyRain, scenery);

  return (
    <div className={styles.alleyScene} aria-hidden="true">
      <GamePicture image={alleyPicture} className={styles.surroundings} />
      <div className={styles.artwork}>
        <GamePicture image={alleyPicture} className={styles.alley} />
        <div ref={unlitAlleyReference} className={styles.unlitAlley}>
          <GamePicture image={alleyLampOffPicture} className={styles.alley} />
        </div>
        <canvas ref={canvasReference} className={styles.rain} />
        {!hasPoses && <GamePicture image={bouncerPicture} className={styles.bouncer} />}
        <canvas
          ref={bouncerReference}
          {...poseSize}
          hidden={!hasPoses}
          className={styles.bouncer}
        />
        <canvas ref={nearCanvasReference} className={styles.rain} />
      </div>
    </div>
  );
}
