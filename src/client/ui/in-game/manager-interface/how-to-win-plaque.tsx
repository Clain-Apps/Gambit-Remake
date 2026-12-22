import { useOffice } from "./office-context";
import styles from "./office-scene.module.scss";

// The sign is part of the office picture, and this is the place to press on it. Where the wall is cut
// off above the monitor, the words show instead.
export function HowToWinPlaque() {
  const { openPage } = useOffice();

  return (
    <button
      type="button"
      className={styles.howToWinPlaque}
      onClick={() => openPage({ name: "how-to-win" })}
    >
      <span className={styles.plaqueWords}>How to Win</span>
    </button>
  );
}
