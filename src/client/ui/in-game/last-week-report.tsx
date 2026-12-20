import type { PastFight } from "@/shared-types/game/player-game-view";
import styles from "./in-game.module.scss";

export function LastWeekReport({ lastWeekFight }: { lastWeekFight: PastFight }) {
  const { winner, weekNumber } = lastWeekFight;

  return (
    <section className={styles.stageSheet}>
      <h2>Last week&rsquo;s report</h2>
      {winner === null ? (
        <p>The week {weekNumber} fight was a draw.</p>
      ) : (
        <p>
          <strong>{winner.name}</strong> won the week {weekNumber} fight.
        </p>
      )}
    </section>
  );
}
