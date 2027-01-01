import type { ReactNode } from "react";
import { fighterFactLabels } from "@/shared-game-rules/fact-labels";
import { Portrait } from "../in-game/portraits/portrait";
import {
  factNames,
  type FactName,
  type FightPair,
  type LearnersFighter,
} from "./introduction-fights";
import styles from "./introduction.module.scss";

const highestStat = 10;

// The two fighters beside each other, line by line, so that they can be compared at a glance.
export function FighterPair({
  pair,
  knownFacts,
  backedId,
  renderAction,
}: {
  pair: FightPair;
  // By fighter.
  knownFacts: Partial<Record<string, FactName[]>>;
  backedId?: string;
  renderAction?(fighter: LearnersFighter): ReactNode;
}) {
  return (
    <div className={styles.pair}>
      {pair.map((fighter) => (
        <article
          key={fighter.id}
          className={styles.fighter}
          aria-label={fighter.name}
          data-backed={fighter.id === backedId || undefined}
        >
          <Portrait
            portrait={fighter.portrait}
            name={fighter.name}
            className={styles.fighterPicture}
          />
          <h2>{fighter.name}</h2>
          <dl className={styles.facts}>
            {factNames.map((name) => {
              const isKnown = knownFacts[fighter.id]?.includes(name) ?? false;
              const isStat = name !== "numberOfFights" && name !== "numberOfWins";
              const value = fighter.facts[name];
              return (
                <div key={name} data-known={isKnown || undefined}>
                  <dt>{fighterFactLabels[name]}</dt>
                  <dd>
                    {isKnown ? (
                      value
                    ) : (
                      <>
                        <span aria-hidden="true">?</span>
                        <span className="visually-hidden">unknown</span>
                      </>
                    )}
                  </dd>
                  {isStat && (
                    <span
                      className={styles.bar}
                      aria-hidden="true"
                      style={{ inlineSize: isKnown ? `${(value / highestStat) * 100}%` : 0 }}
                    />
                  )}
                </div>
              );
            })}
          </dl>
          {renderAction && <div className={styles.fighterActions}>{renderAction(fighter)}</div>}
        </article>
      ))}
    </div>
  );
}
