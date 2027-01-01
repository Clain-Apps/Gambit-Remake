import { gameContents } from "@/shared-game-rules/game-modes";
import { learnableStatLabels } from "@/shared-game-rules/fact-labels";
import type { GameMode } from "@/shared-types/game/game-mode";
import type { FighterRecord, KnownFact, LearnableStatName } from "@/shared-types/game/fighter";
import styles from "./learnable-stats.module.scss";

const statOrder: LearnableStatName[] = [
  "numberOfFights",
  "numberOfWins",
  "skill",
  "strength",
  "fitness",
  "intelligence",
  "aggression",
  "publicity",
];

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
  const statNames = gameContents[gameMode].hasPublicity
    ? statOrder
    : statOrder.filter((name) => name !== "publicity");
  return (
    <dl className={styles.panel} aria-label="Stats">
      {statNames.map((name) => (
        <LearnableStat
          key={name}
          label={learnableStatLabels[name]}
          fact={readFact(fighter, name, weekNumber)}
        />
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

// Publicity is the one stat that everybody learns by themselves, every week.
function readFact(
  { facts, publicity }: FighterRecord,
  name: LearnableStatName,
  weekNumber: number,
): KnownFact<number> | undefined {
  return name === "publicity" ? { value: publicity, observedInWeek: weekNumber } : facts[name];
}
