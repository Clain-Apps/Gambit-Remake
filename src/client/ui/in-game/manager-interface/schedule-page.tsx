import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";

export function SchedulePage() {
  const { weekNumber, maximumWeekNumber, weekFighters, pastFights } = useOffice().gameView;

  return (
    <>
      <PageTitle>Schedule</PageTitle>
      <af-heading level="3">This week (week {weekNumber})</af-heading>
      <ul>
        {weekFighters.map((fighter) => (
          <li key={fighter.id}>
            <PersonButton kind="fighter" id={fighter.id} name={fighter.name} />
          </li>
        ))}
      </ul>

      <af-heading level="3">Coming weeks</af-heading>
      <p>
        {weekNumber >= maximumWeekNumber
          ? "This is the last fight of the match."
          : `Not announced. Each week's fighters are only drawn when that week starts. The match ends after week ${maximumWeekNumber}.`}
      </p>

      <af-heading level="3">Earlier fights</af-heading>
      {pastFights.length === 0 && <p>None yet.</p>}
      <ul className={styles.plainList}>
        {pastFights.toReversed().map((fight) => (
          <li key={fight.weekNumber}>
            Week {fight.weekNumber}: {fight.fighters.map(({ name }) => name).join(" vs ")}.{" "}
            {fight.winner === null ? "Draw." : `${fight.winner.name} won.`}
          </li>
        ))}
      </ul>
    </>
  );
}
