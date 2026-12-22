import { Fragment } from "react";
import { calculateFighterMultiplier, winningsRules } from "@/shared-game-rules/betting-rules";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageBanner } from "./page-banner";
import { PersonButton } from "./person-button";
import { bannerPictures } from "./pictures/office-pictures";

export function SchedulePage() {
  const { weekNumber, maximumWeekNumber, weekFighters, pastFights } = useOffice().gameView;

  return (
    <>
      <PageBanner image={bannerPictures.schedule} title="Schedule" />
      <h3>This week (week {weekNumber})</h3>
      <ul className={styles.plainList}>
        {weekFighters.map((fighter) => (
          <li key={fighter.id}>
            <PersonButton kind="fighter" {...fighter} />
          </li>
        ))}
      </ul>
      <HowBetsPay fighterCount={weekFighters.length} />

      <h3>Coming weeks</h3>
      <p>
        {weekNumber >= maximumWeekNumber
          ? "This is the last fight of the match."
          : `Not announced. Each week's fighters are only drawn when that week starts. The match ends after week ${maximumWeekNumber}.`}
      </p>

      <h3>Earlier fights</h3>
      {pastFights.length === 0 && <p>None yet.</p>}
      <ul className={styles.plainList}>
        {pastFights.toReversed().map((fight) => (
          <li key={fight.weekNumber}>
            Week {fight.weekNumber}:{" "}
            {fight.fighters.map((fighter, index) => (
              <Fragment key={fighter.id}>
                {index > 0 && " vs "}
                <PersonButton kind="fighter" id={fighter.id} name={fighter.name} />
              </Fragment>
            ))}
            . {fight.winner === null ? "Draw." : `${fight.winner.name} won.`}
          </li>
        ))}
      </ul>
    </>
  );
}

function HowBetsPay({ fighterCount }: { fighterCount: number }) {
  return (
    <details>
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
      <p>
        The fight is still a placeholder that picks a living fighter at random, so nobody is a
        favourite.
      </p>
    </details>
  );
}
