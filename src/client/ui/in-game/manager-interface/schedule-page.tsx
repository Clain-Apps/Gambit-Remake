import { Fragment } from "react";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import { calculateFighterMultiplier, winningsRules } from "@/shared-game-rules/betting-rules";
import type { FighterIdentity } from "@/shared-types/game/fighter";
import sharedStyles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";
import styles from "./schedule-page.module.scss";

export function SchedulePage() {
  const { weekNumber, maximumWeekNumber, weekFighters, pastFights } = useOffice().gameView;

  return (
    <>
      <header className={sharedStyles.cardHeader}>
        <PageTitle>Fight Schedule</PageTitle>
        <p>
          Week {weekNumber} of {maximumWeekNumber}
        </p>
      </header>
      <ThisWeeksFight fighters={weekFighters} />
      <HowBetsPay fighterCount={weekFighters.length} />

      <section className={sharedStyles.cardSection}>
        <h3>Coming weeks</h3>
        <p>
          {weekNumber >= maximumWeekNumber
            ? "This is the last fight of the match."
            : "Drawn at the start of each week."}
        </p>
      </section>

      <section className={sharedStyles.cardSection}>
        <h3>Earlier fights</h3>
        {pastFights.length === 0 && <p className={sharedStyles.quietText}>None yet.</p>}
        <ol className={styles.earlierFights}>
          {pastFights.toReversed().map(({ weekNumber: week, fighters, winner }) => (
            <li key={week}>
              <span className={styles.week}>
                <span aria-hidden="true">W{week}</span>
                <span className="visually-hidden">Week {week}:</span>
              </span>
              <span>
                {fighters.map(({ id, name }, index) => (
                  <Fragment key={id}>
                    {index > 0 && " vs "}
                    <PersonButton kind="fighter" id={id} name={name} />
                  </Fragment>
                ))}{" "}
                <span className={styles.result}>
                  · {winner === null ? "Draw" : `${winner.name} won`}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

// Two face each other. More than two all fight at once, so nothing pairs them up.
function ThisWeeksFight({ fighters }: { fighters: FighterIdentity[] }) {
  const { openPage } = useOffice();
  const isDuel = fighters.length === 2;

  return (
    <ul className={isDuel ? styles.duel : styles.everybodyAtOnce} aria-label="This week's fight">
      {fighters.map(({ id, name, portrait }) => (
        <li key={id}>
          <button type="button" onClick={() => openPage({ name: "fighter", fighterId: id })}>
            <Portrait portrait={portrait} name={name} className={styles.face} />
            {name}
          </button>
        </li>
      ))}
    </ul>
  );
}

function HowBetsPay({ fighterCount }: { fighterCount: number }) {
  return (
    <details className={`${sharedStyles.cardSection} ${styles.howBetsPay}`}>
      <summary>How bets pay</summary>
      <p>
        Nothing is taken now. When the fight ends, the stake is taken from whatever money you have
        then. A win pays ${winningsRules.baseAmount} plus {winningsRules.stakeMultiplier} times the
        stake plus ${winningsRules.amountPerPublicity} per point of the fighters&rsquo; total
        publicity, all multiplied by {Number(calculateFighterMultiplier(fighterCount).toFixed(2))}{" "}
        for this week&rsquo;s {fighterCount} fighters. Managing the winner earns at least $
        {winningsRules.ownedWinnerAmount}, with or without a bet. Rivals see who you backed and the
        size on fight day, but never the amount.
      </p>
    </details>
  );
}
