import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import { PublicityRating } from "@/client/ui/in-game/publicity-rating/publicity-rating";
import { isBattleRoyale } from "@/shared-game-rules/fight-sizes";
import type { RankedFighter } from "@/shared-types/game/fighter";
import sharedStyles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import styles from "./schedule-page.module.scss";
import { YourFighterMark } from "./your-fighter-mark";

// Who fights in the coming weeks. This week's fight is on the monitor.
export function SchedulePage() {
  const { upcomingFights } = useOffice().gameView;

  return (
    <>
      <header className={sharedStyles.cardHeader}>
        <PageTitle>Fight Schedule</PageTitle>
      </header>
      {upcomingFights.map(({ weekNumber, fighters }) => (
        <section key={weekNumber} className={styles.week}>
          <h3>
            Week {weekNumber}
            {isBattleRoyale(fighters.length) && " · Battle royale"}
          </h3>
          <ul className={styles.fighters}>
            {fighters.map((fighter) => (
              <ScheduledFighter key={fighter.id} fighter={fighter} />
            ))}
          </ul>
        </section>
      ))}
    </>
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
