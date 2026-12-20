import { useOffice } from "./office-context";
import styles from "./office-scene.module.scss";

// The sign on the office wall. The whole sign opens How to Win.
export function HowToWinPlaque() {
  const { openPage } = useOffice();

  return (
    <button
      type="button"
      className={styles.howToWinPlaque}
      onClick={() => openPage({ name: "how-to-win" })}
    >
      <span className={styles.plaqueTitle}>How to Win</span>
      <span className={styles.plaqueRoute}>
        <CoinsIcon />
        <span className={styles.plaqueRouteName}>Wealth</span>
      </span>
      <span className={styles.plaqueRoute}>
        <SkullIcon />
        <span className={styles.plaqueRouteName}>Sinister</span>
      </span>
      <span className={styles.plaqueRoute}>
        <CupIcon />
        <span className={styles.plaqueRouteName}>Domination</span>
      </span>
    </button>
  );
}

function CoinsIcon() {
  return (
    <svg className={styles.plaqueIcon} viewBox="0 0 24 24" aria-hidden="true">
      <ellipse cx="12" cy="18" rx="8" ry="3" />
      <ellipse cx="12" cy="13.5" rx="8" ry="3" />
      <ellipse cx="12" cy="9" rx="8" ry="3" />
      <ellipse cx="12" cy="4.5" rx="8" ry="3" />
    </svg>
  );
}

function SkullIcon() {
  return (
    <svg className={styles.plaqueIcon} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2C6.5 2 3 5.8 3 10.5c0 2.8 1.3 4.6 3 5.6V20h3v-2h2v2h2v-2h2v2h3v-3.9c1.7-1 3-2.8 3-5.6C21 5.8 17.5 2 12 2Zm-3.5 12a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Zm7 0a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
    </svg>
  );
}

function CupIcon() {
  return (
    <svg className={styles.plaqueIcon} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 2h12v2h4v3c0 3-2.2 5-5 5.4A6 6 0 0 1 13 15.9V19h4v3H7v-3h4v-3.1a6 6 0 0 1-4-3.5C4.2 12 2 10 2 7V4h4V2Zm0 4H4v1c0 1.5.8 2.6 2.1 3.1C6 9.6 6 9.1 6 8.6V6Zm12 0v2.6c0 .5 0 1-.1 1.5C19.2 9.6 20 8.5 20 7V6h-2Z" />
    </svg>
  );
}
