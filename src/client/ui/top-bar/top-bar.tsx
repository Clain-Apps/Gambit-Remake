import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  readIsPowerSaving,
  setPowerSaving,
  subscribeToPowerSaving,
} from "@/client/ui/power-saving";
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
      <TimeOfDay />
      <div className={styles.profile}>{profileButton}</div>
      <PowerSavingSwitch />
      <VolumeButton className={styles.iconButton} />
      <HowTheGameWorksButton className={styles.iconButton} />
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

function PowerSavingSwitch() {
  const isPowerSaving = useSyncExternalStore(
    subscribeToPowerSaving,
    readIsPowerSaving,
    () => false,
  );

  useEffect(() => {
    document.documentElement.toggleAttribute("data-power-saving", isPowerSaving);
  }, [isPowerSaving]);

  return (
    <button
      type="button"
      className={styles.iconButton}
      aria-label="Power saving"
      aria-pressed={isPowerSaving}
      title={isPowerSaving ? "Power saving is on" : "Full effects are on"}
      onClick={() => setPowerSaving(!isPowerSaving)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2.5" y="7" width="16" height="10" rx="2" />
        <path d="M21.5 10.5v3" />
        {isPowerSaving ? (
          <path className={styles.filled} d="M5 9.5h3.5v5H5z" />
        ) : (
          <path className={styles.filled} d="M5 9.5h11v5H5z" />
        )}
      </svg>
    </button>
  );
}
