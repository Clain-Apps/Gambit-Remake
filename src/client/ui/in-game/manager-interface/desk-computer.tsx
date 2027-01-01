import { GamePicture } from "@/client/ui/game-picture";
import { NextFight } from "./next-fight";
import styles from "./office-scene.module.scss";
import { computerPictures } from "./pictures/office-pictures";

export function DeskComputer() {
  return (
    <>
      <div className={styles.monitor}>
        <GamePicture image={computerPictures.monitor} className={styles.monitorFrame} />
        <div className={styles.monitorPage}>
          <NextFight />
        </div>
      </div>
      <GamePicture image={computerPictures.keyboard} className={styles.keyboard} />
      <GamePicture image={computerPictures.mouse} className={styles.mouse} />
    </>
  );
}
