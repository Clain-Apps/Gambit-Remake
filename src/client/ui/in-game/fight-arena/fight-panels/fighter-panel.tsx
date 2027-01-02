import { listLearnableStats } from "@/client/ui/in-game/list-learnable-stats";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { FighterRecord, KnownFact, RankedFighter } from "@/shared-types/game/fighter";
import type { GameMode } from "@/shared-types/game/game-mode";
import type { FightSide } from "./fight-panels";
import styles from "./fighter-panel.module.scss";

// One fighter in the fight: every stat this manager has learned, and how many weeks ago that was.
export function FighterPanel({
  fighter,
  record,
  weekNumber,
  gameMode,
  side,
}: {
  fighter: RankedFighter;
  // Undefined when this manager has never heard of them.
  record: FighterRecord | undefined;
  weekNumber: number;
  gameMode: GameMode;
  side: FightSide | undefined;
}) {
  const { name, portrait, publicity } = fighter;
  const stats = listLearnableStats({ facts: record?.facts ?? {}, publicity }, weekNumber, gameMode);

  return (
    <article className={styles.panel} data-side={side} aria-label={name}>
      <header className={styles.header}>
        <Portrait portrait={portrait} name={name} className={styles.portrait} />
        <h2 className={styles.name}>{name}</h2>
        {record?.isDead ? (
          <span className={styles.mark}>Dead</span>
        ) : (
          record?.isYours && <span className={styles.mark}>Yours</span>
        )}
      </header>
      <dl className={styles.stats}>
        {stats.map(({ name: statName, label, fact }) => (
          <div
            key={statName}
            className={styles.stat}
            data-unknown={fact === undefined || undefined}
          >
            <dt>{label}</dt>
            <StatValue fact={fact} weekNumber={weekNumber} />
          </div>
        ))}
      </dl>
    </article>
  );
}

function StatValue({
  fact,
  weekNumber,
}: {
  fact: KnownFact<number> | undefined;
  weekNumber: number;
}) {
  if (fact === undefined) {
    return (
      <dd>
        <span className={styles.value} aria-hidden="true">
          ?
        </span>
        <span className="visually-hidden">unknown</span>
      </dd>
    );
  }
  const weeksAgo = weekNumber - fact.observedInWeek;
  return (
    <dd>
      <span className={styles.value}>{fact.value}</span>{" "}
      <span className={styles.age}>{weeksAgo <= 0 ? "now" : `${weeksAgo}w ago`}</span>
    </dd>
  );
}
