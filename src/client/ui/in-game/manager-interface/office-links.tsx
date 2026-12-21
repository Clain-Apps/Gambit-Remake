import type { GameImage } from "@/client/asset-preloading/game-image";
import { GamePicture } from "@/client/ui/game-picture";
import { useOffice } from "./office-context";
import styles from "./office-scene.module.scss";
import { deskPictures } from "./pictures/office-pictures";

// The desk: the way to everything that is not this week's fight, the sign or your own time. Each
// thing on it is a picture with a strip of tape that says, in words, what it is.
export function OfficeLinks() {
  const { gameView, openPage } = useOffice();
  const { weekNumber } = gameView;
  const { jobSeekers, employees, fighters, evidence, loan, activity } = gameView.office;
  const yourFighters = fighters.filter(({ isYours }) => isYours);
  const team = [...yourFighters, ...employees];
  const newsThisWeek = activity.filter((entry) => entry.weekNumber === weekNumber).length;
  const hasDebt = loan !== null && loan.debt > 0;

  return (
    <nav aria-label="Office" className={styles.desk}>
      <button
        type="button"
        className={`${styles.deskItem} ${styles.newspaper}`}
        onClick={() => openPage({ name: "job-seekers" })}
      >
        <DeskArt image={deskPictures.newspaper} />
        <span className={styles.tapeLabel}>Job Seekers ({jobSeekers.length})</span>
      </button>

      <button
        type="button"
        className={`${styles.deskItem} ${styles.clipboard}`}
        onClick={() => openPage({ name: "my-team" })}
      >
        <DeskArt image={deskPictures.clipboard} />
        <span className={styles.tapeLabel}>My Team ({team.length})</span>
      </button>

      <button
        type="button"
        className={`${styles.deskItem} ${styles.binder}`}
        onClick={() => openPage({ name: "intel" })}
      >
        <DeskArt image={deskPictures.binder} />
        <span className={styles.tapeLabel}>Intel</span>
      </button>

      <button
        type="button"
        className={`${styles.deskItem} ${styles.loan}`}
        onClick={() => openPage({ name: "loan-shark" })}
      >
        <DeskArt image={hasDebt ? deskPictures.loanAgreement : deskPictures.loanSharkCard} />
        <span className={styles.tapeLabel}>
          Loan Shark
          {hasDebt && <span className={styles.debt}>You owe ${loan.debt}</span>}
        </span>
      </button>

      {evidence.length > 0 ? (
        <button
          type="button"
          className={`${styles.deskItem} ${styles.evidenceEnvelope}`}
          onClick={() => openPage({ name: "evidence" })}
        >
          <DeskArt image={deskPictures.evidenceEnvelope} />
          <span className={styles.tapeLabel}>Evidence ({evidence.length})</span>
        </button>
      ) : (
        <span className={styles.ashtray}>
          <DeskArt image={deskPictures.ashtray} />
        </span>
      )}

      <button
        type="button"
        className={`${styles.deskItem} ${styles.phone}`}
        onClick={() => openPage({ name: "activity" })}
      >
        <DeskArt image={deskPictures.phone} />
        <span className={styles.tapeLabel}>Phone{newsThisWeek > 0 && ` (${newsThisWeek})`}</span>
      </button>
    </nav>
  );
}

// Without its picture, a thing on the desk is a blank card, so there is always something to press.
function DeskArt({ image }: { image: GameImage }) {
  return (
    <GamePicture
      image={image}
      className={styles.deskArt}
      fallback={<span className={styles.blankCard} />}
    />
  );
}
