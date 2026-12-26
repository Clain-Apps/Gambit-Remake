import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import { PublicityRating } from "@/client/ui/in-game/publicity-rating/publicity-rating";
import { isBattleRoyale } from "@/shared-game-rules/fight-sizes";
import type { RankedFighter } from "@/shared-types/game/fighter";
import { listComingEvents, type ComingEvent } from "./list-coming-events";
import sharedStyles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import styles from "./schedule-page.module.scss";
import { YourFighterMark } from "./fist-marks";

// Who fights in the coming weeks, and everything else with a date. This week's fight is on the monitor.
export function SchedulePage() {
  const { gameView } = useOffice();
  const { upcomingFights } = gameView;
  const events = listComingEvents(gameView);
  const weekNumbers = new Set([...upcomingFights, ...events].map(({ weekNumber }) => weekNumber));

  return (
    <>
      <header className={sharedStyles.cardHeader}>
        <PageTitle>Schedule</PageTitle>
      </header>
      {[...weekNumbers]
        .toSorted((one, other) => one - other)
        .map((weekNumber) => (
          <ScheduledWeek
            key={weekNumber}
            weekNumber={weekNumber}
            fighters={
              upcomingFights.find((fight) => fight.weekNumber === weekNumber)?.fighters ?? []
            }
            events={events.filter((event) => event.weekNumber === weekNumber)}
          />
        ))}
    </>
  );
}

function ScheduledWeek({
  weekNumber,
  fighters,
  events,
}: {
  weekNumber: number;
  fighters: RankedFighter[];
  events: ComingEvent[];
}) {
  const isThisWeek = useOffice().gameView.weekNumber === weekNumber;
  return (
    <section className={styles.week}>
      <h3>
        {isThisWeek ? "This week" : `Week ${weekNumber}`}
        {isBattleRoyale(fighters.length) && " · Battle royale"}
      </h3>
      {events.length > 0 && (
        <ul className={styles.events}>
          {events.map(({ id, description }) => (
            <li key={id}>{description}</li>
          ))}
        </ul>
      )}
      {fighters.length > 0 && (
        <ul className={styles.fighters}>
          {fighters.map((fighter) => (
            <ScheduledFighter key={fighter.id} fighter={fighter} />
          ))}
        </ul>
      )}
    </section>
  );
}

function ScheduledFighter({
  fighter: { id, name, portrait, publicity },
}: {
  fighter: RankedFighter;
}) {
  const { gameView, openPage } = useOffice();
  const isYours = gameView.office.fighters.some((known) => known.id === id && known.isYours);
  return (
    <li>
      <button type="button" onClick={() => openPage({ name: "fighter", fighterId: id })}>
        <span className={styles.faceAndMark}>
          <Portrait portrait={portrait} name={name} className={styles.face} />
          {isYours && <YourFighterMark className={styles.yourFighter} />}
        </span>
        <span className={styles.name}>{name}</span>
        {publicity > 0 && <PublicityRating publicity={publicity} />}
      </button>
    </li>
  );
}
