import type { ReactNode } from "react";
import { HowToPlayButton } from "./how-to-play-button";
import styles from "./top-bar.module.scss";
import { VolumeButton } from "./volume-button";

// What matters on every screen: the way back, who is playing and their settings, and how to play. Anything about a lobby or a game belongs to its own screen.
export function TopBar({
  onBack,
  profileButton,
}: {
  onBack?: () => void;
  profileButton: ReactNode;
}) {
  return (
    <header className={styles.topBar}>
      <button
        type="button"
        className={styles.back}
        aria-label="Back"
        disabled={onBack === undefined}
        onClick={onBack}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m15 4-8 8 8 8" />
        </svg>
        <span className={styles.backWord} aria-hidden="true">
          Back
        </span>
      </button>
      <div className={styles.profile}>{profileButton}</div>
      <VolumeButton className={styles.iconButton} />
      <HowToPlayButton />
    </header>
  );
}
