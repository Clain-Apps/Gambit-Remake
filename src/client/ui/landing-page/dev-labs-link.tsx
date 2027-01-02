import Link from "next/link";
import styles from "./landing-page.module.scss";

// The way to the tools for developing the game. A plain white tile, so that nobody takes it for part of
// the game.
export function DevLabsLink() {
  return (
    <Link href="/dashboard" className={styles.devButton}>
      {/* A flask, a test tube and their bubbles. */}
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <rect x="30" y="7" width="32" height="10" rx="4" />
        <path d="M34 17v28L8 86q-2 10 8 10h60q8-2 7-9M58 17v28l24 39" />
        <path d="M33 63h27l15 25H18Z" />
        <path d="M58 25h-6M58 35h-3M58 45h-6" />
        <rect x="74" y="36" width="23" height="7" rx="3.5" />
        <path d="M78 43v45q0 8 7.500 8t7.500-8V43M93 52h-6M93 61h-3M93 70h-6M93 79h-3" />
        <circle cx="45" cy="76" r="4" />
        <circle cx="57" cy="70" r="3" />
        <circle cx="79" cy="14" r="3.5" />
        <circle cx="88" cy="25" r="3.5" />
      </svg>
      Dev
    </Link>
  );
}
