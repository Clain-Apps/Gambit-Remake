import type { CSSProperties } from "react";
import type { FightRecording } from "@/shared-types/game/fight-recording";
import styles from "./winner-call.module.scss";

// "<name> Wins!" slams down over the ring when the fight is over, and stays there.
export function WinnerCall({ recording: { fighters, winnerId } }: { recording: FightRecording }) {
  const winner = fighters.find(({ id }) => id === winnerId);
  const [topLine, bottomLine] = winner === undefined ? ["It’s a", "Draw!"] : [winner.name, "Wins!"];
  // A long name gets smaller letters instead of running out of the picture.
  const longestLine = Math.max(topLine.length, bottomLine.length);

  return (
    <p
      role="status"
      className={styles.winnerCall}
      style={{ "--letters": longestLine } as CSSProperties}
    >
      <span className={styles.name}>{topLine}</span>{" "}
      <span className={styles.wins}>{bottomLine}</span>
    </p>
  );
}
