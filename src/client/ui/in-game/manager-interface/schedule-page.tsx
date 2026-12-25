import { Fragment } from "react";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import { PublicityStars } from "@/client/ui/in-game/publicity-stars";
import { calculateFighterMultiplier, winningsRules } from "@/shared-game-rules/betting-rules";
import { calculateFightBonus } from "@/shared-game-rules/publicity-rules";
import { battleRoyaleRules, isBattleRoyale } from "@/shared-game-rules/fight-sizes";
import type { RankedFighter } from "@/shared-types/game/fighter";
import sharedStyles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";
import styles from "./schedule-page.module.scss";

export function SchedulePage() {
  const { weekNumber, weekFighters, pastFights } = useOffice().gameView;

  return (
    <>
      <header className={sharedStyles.cardHeader}>
        <PageTitle>Fight Schedule</PageTitle>
        <p>Week {weekNumber}</p>
      </header>
      <ThisWeeksFight fighters={weekFighters} />
      <HowBetsPay fighters={weekFighters} />

      <section className={sharedStyles.cardSection}>
        <h3>Coming weeks</h3>
        <p>
          Drawn at the start of each week. Three fight at once from week 6, and four from week 11.
          From week {battleRoyaleRules.firstWeekToAnnounce}, the news sometimes announces a battle
          royale of {battleRoyaleRules.fighterCount} for the next week.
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
function ThisWeeksFight({ fighters }: { fighters: RankedFighter[] }) {
  const { openPage } = useOffice();
  const isDuel = fighters.length === 2;

  return (
    <ul className={isDuel ? styles.duel : styles.everybodyAtOnce} aria-label="This week's fight">
      {fighters.map(({ id, name, portrait, publicity }) => (
        <li key={id}>
          <button type="button" onClick={() => openPage({ name: "fighter", fighterId: id })}>
            <Portrait portrait={portrait} name={name} className={styles.face} />
            <span>
              {name} <PublicityStars publicity={publicity} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function HowBetsPay({ fighters }: { fighters: RankedFighter[] }) {
  return (
    <details className={`${sharedStyles.cardSection} ${styles.howBetsPay}`}>
      <summary>How bets pay</summary>
      <p>
        Nothing is taken now. When the fight ends, the stake is taken from whatever money you have
        then. A win pays ${winningsRules.baseAmount} plus {winningsRules.stakeMultiplier} times the
        stake, multiplied by {Number(calculateFighterMultiplier(fighters.length).toFixed(2))} for
        this week&rsquo;s {fighters.length} fighters
        {isBattleRoyale(fighters.length) && ", double in a battle royale"}.
      </p>
      <p>
        The fighters&rsquo; publicity makes this fight pay {calculateFightBonus(fighters)}% more,
        whoever wins. Promotions this week can still raise that.
      </p>
      <p>
        If the winner has a manager, that manager takes {winningsRules.managersCutPercentage}% of
        what everybody else wins on them. Your own fighter pays you{" "}
        {winningsRules.ownFighterMultiplier} times as much, and at least $
        {winningsRules.ownedWinnerAmount} without any bet.
      </p>
      <p>Rivals see who you backed and the size on fight day, but never the amount.</p>
    </details>
  );
}
