import { listLearnableStats } from "@/client/ui/in-game/list-learnable-stats";
import type { GameMode } from "@/shared-types/game/game-mode";
import type { FighterRecord, KnownFact } from "@/shared-types/game/fighter";
import styles from "./learnable-stats.module.scss";

// Everything about a fighter that is a number to be learned, each shown in the same way: what it was,
// and the week that was seen. A question mark until then.
export function LearnableStats({
  fighter,
  weekNumber,
  gameMode,
}: {
  fighter: FighterRecord;
  weekNumber: number;
  gameMode: GameMode;
}) {
  return (
    <dl className={styles.panel} aria-label="Stats">
      {listLearnableStats(fighter, weekNumber, gameMode).map(({ name, label, fact }) => (
        <LearnableStat key={name} label={label} fact={fact} />
      ))}
    </dl>
  );
}

function LearnableStat({ label, fact }: { label: string; fact: KnownFact<number> | undefined }) {
  return (
    <div className={styles.stat} data-unknown={fact === undefined || undefined}>
      <dt>{label}</dt>
      <dd>
        {fact === undefined ? (
          <>
            <span className={styles.value} aria-hidden="true">
              ?
            </span>
            <span className="visually-hidden">unknown</span>
          </>
        ) : (
          <>
            <span className={styles.value}>{fact.value}</span>{" "}
            <span className={styles.week}>
              <span className="visually-hidden">seen in </span>wk {fact.observedInWeek}
            </span>
          </>
        )}
      </dd>
    </div>
  );
}
