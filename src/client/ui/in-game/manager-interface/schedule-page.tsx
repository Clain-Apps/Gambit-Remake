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
            Week {fight.weekNumber}: {fight.fighters.map(({ name }) => name).join(" vs ")}.{" "}
            {fight.winner === null ? "Draw." : `${fight.winner.name} won.`}
          </li>
        ))}
      </ul>
    </>
  );
}
