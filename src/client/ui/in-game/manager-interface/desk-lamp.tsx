import { GamePicture } from "@/client/ui/game-picture";
import styles from "./office-scene.module.scss";
import { deskLampPicture } from "./pictures/office-pictures";

export function DeskLamp() {
  return (
    <div className={styles.lamp} aria-hidden="true">
      <GamePicture image={deskLampPicture} className={styles.lampFrame} />
    </div>
  );
}
