import { useEffect, useState, type ReactNode } from "react";
import { HowTheGameWorksButton } from "./how-the-game-works-button";
import styles from "./top-bar.module.scss";
import { VolumeButton } from "./volume-button";

// What matters on every screen: the way back, the time outside the game, who is playing, and how Gambit
// runs on this device. Anything about a lobby or a game belongs to its own screen.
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
      <HowTheGameWorksButton className={styles.iconButton} />
      <TimeOfDay />
    </header>
  );
}

// The player's own clock, so that nobody has to leave the game to see how late it is.
function TimeOfDay() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const millisecondsToNextMinute = 60_000 - (now.getTime() % 60_000);
    const timer = setTimeout(() => setNow(new Date()), millisecondsToNextMinute);
    return () => clearTimeout(timer);
  }, [now]);

  return (
    <time className={styles.timeOfDay} dateTime={now.toISOString()}>
      <span className="visually-hidden">Time of day: </span>
      {now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
    </time>
  );
}
