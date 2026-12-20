import { LatestActivity } from "./activity-list";
import { useOffice } from "./office-context";
import styles from "./office-scene.module.scss";
import { PhoneTabs } from "./phone-tabs";

const namesOnTheClipboard = 3;

// The desk: the way to everything that is not this week's fight, the sign or your own time.
export function OfficeLinks() {
  const { gameView, openPage } = useOffice();
  const { jobSeekers, employees, fighters, evidence, loan } = gameView.office;
  const yourFighters = fighters.filter(({ isYours }) => isYours);
  const team = [...yourFighters, ...employees];
  const hasDebt = loan !== null && loan.debt > 0;

  return (
    <nav aria-label="Office" className={styles.desk}>
      <button
        type="button"
        className={`${styles.deskItem} ${styles.newspaper}`}
        onClick={() => openPage({ name: "job-seekers" })}
      >
        <span className={styles.newspaperMasthead}>Job Seekers</span>
        <span className={styles.newspaperDeck}>
          ({jobSeekers.length}) looking for work this week
        </span>
      </button>

      <button
        type="button"
        className={`${styles.deskItem} ${styles.clipboard}`}
        onClick={() => openPage({ name: "my-team" })}
      >
        <span className={styles.clipboardTitle}>My Team ({team.length})</span>
        {team.slice(0, namesOnTheClipboard).map(({ id, name }, index) => (
          <span key={id} className={styles.clipboardLine}>
            {String(index + 1).padStart(2, "0")} {name}
          </span>
        ))}
        {team.length > namesOnTheClipboard && (
          <span className={styles.clipboardLine}>+{team.length - namesOnTheClipboard} more</span>
        )}
      </button>

      <button
        type="button"
        className={`${styles.deskItem} ${styles.binder}`}
        onClick={() => openPage({ name: "intel" })}
      >
        <span className={styles.binderLabel}>Intel</span>
      </button>

      {evidence.length > 0 && (
        <button
          type="button"
          className={`${styles.deskItem} ${styles.evidenceEnvelope}`}
          onClick={() => openPage({ name: "evidence" })}
        >
          Evidence ({evidence.length})
        </button>
      )}

      <button
        type="button"
        className={`${styles.deskItem} ${styles.businessCard}`}
        onClick={() => openPage({ name: "loan-shark" })}
      >
        <span className={styles.businessCardFin} aria-hidden="true" />
        <span className={styles.businessCardName}>Loan Shark</span>
        {hasDebt && <span className={styles.debt}>You owe ${loan.debt}</span>}
      </button>

      <div className={`${styles.deskItem} ${styles.phone}`}>
        <PhoneTabs />
        <LatestActivity />
      </div>
    </nav>
  );
}
