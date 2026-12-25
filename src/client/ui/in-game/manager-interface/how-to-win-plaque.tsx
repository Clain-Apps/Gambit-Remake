import { GamePicture } from "@/client/ui/game-picture";
import { useOffice } from "./office-context";
import styles from "./office-scene.module.scss";
import { howToWinSignPicture } from "./pictures/office-pictures";

// The sign on the wall. Where the wall is cut off above the monitor, the words show instead.
export function HowToWinPlaque() {
  const { openPage } = useOffice();

  return (
    <button
      type="button"
      className={styles.howToWinPlaque}
      onClick={() => openPage({ name: "how-to-win" })}
    >
      <GamePicture image={howToWinSignPicture} className={styles.plaquePicture} />
      <span className={styles.plaqueWords}>How to Win</span>
    </button>
  );
}
