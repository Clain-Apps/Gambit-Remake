import { GamePicture } from "@/client/ui/game-picture";
import { MoneyChange } from "../money-change";
import { useOffice } from "../office-context";
import { deskPictures } from "../pictures/office-pictures";
import styles from "./desk.module.scss";
import { pickPhoneSubjects } from "./phone-subjects";

const linesOnScreen = 8;

// The latest from the phone, newest first. Its lines are too thin to press one by one, so the whole
// phone opens the full history.
export function Phone() {
  const { gameView, openPage } = useOffice();
  const { urgent, hiddenUrgentCount, ordinary } = pickPhoneSubjects(gameView.office, linesOnScreen);

  return (
    <button
      type="button"
      className={`${styles.deskObject} ${styles.phone}`}
      onClick={() => openPage({ name: "phone-history" })}
    >
      <GamePicture image={deskPictures.phone} className={styles.objectArt} />
      <span className="visually-hidden">Phone: </span>
      <span className={styles.phoneScreen}>
        {urgent.map(({ id, subject }) => (
          <span key={id} className={styles.phoneLine} data-urgent>
            <span className={styles.phoneSubject}>{subject}</span>
          </span>
        ))}
        {hiddenUrgentCount > 0 && (
          <span className={styles.phoneLine} data-urgent>
            +{hiddenUrgentCount} more urgent
          </span>
        )}
        {ordinary.map(({ id, subject, moneyChange }) => (
          <span key={id} className={styles.phoneLine}>
            <span className={styles.phoneSubject}>{subject}</span>
            {moneyChange !== undefined && <MoneyChange amount={moneyChange} />}
          </span>
        ))}
        {urgent.length + ordinary.length === 0 && (
          <span className={styles.phoneLine}>No messages</span>
        )}
      </span>
    </button>
  );
}
