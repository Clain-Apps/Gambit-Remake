import { NeonFist } from "./neon-fist";
import styles from "./your-fighter-mark.module.scss";

// Gambit's pink neon fist, small. It marks a fighter as yours wherever their face is shown.
export function YourFighterMark({ className = "" }: { className?: string }) {
  return (
    <span className={`${styles.mark} ${className}`}>
      <NeonFist className={styles.fist} />
      <span className="visually-hidden">, your fighter</span>
    </span>
  );
}
