import type { ActivityEntry } from "@/shared-types/game/activity";
import { MoneyChange } from "../money-change";
import { useOffice } from "../office-context";
import { deskPictures } from "../pictures/office-pictures";
import { DeskObject } from "./desk-object";
import deskStyles from "./desk.module.scss";
import styles from "./object-face.module.scss";
import { pickPhoneSubjects } from "./phone-subjects";

const linesOnScreen = 12;

// The latest from the phone, newest first. Picking it up shows everything.
export function Phone() {
  const { urgent, hiddenUrgentCount, ordinary } = pickPhoneSubjects(
    useOffice().gameView.office,
    linesOnScreen,
  );

  return (
    <DeskObject
      image={deskPictures.phone}
      className={deskStyles.phone}
      label="Phone"
      page={{ name: "phone-history" }}
    >
      <div className={styles.face}>
        <div className={styles.phoneScreen}>
          <ul className={styles.phoneLines} aria-label="Latest on the phone">
            {urgent.map((entry) => (
              <li key={entry.id} className={styles.phoneLine} data-urgent>
                <PhoneLine entry={entry} />
              </li>
            ))}
            {hiddenUrgentCount > 0 && (
              <li className={styles.phoneLine} data-urgent>
                {hiddenUrgentCount} more urgent
              </li>
            )}
            {ordinary.map((entry) => (
              <li key={entry.id} className={styles.phoneLine}>
                <PhoneLine entry={entry} />
              </li>
            ))}
            {urgent.length + ordinary.length === 0 && (
              <li className={styles.phoneLine}>No messages</li>
            )}
          </ul>
        </div>
      </div>
    </DeskObject>
  );
}

export function PhoneLine({ entry: { subject, moneyChange } }: { entry: ActivityEntry }) {
  return (
    <>
      <span className={styles.phoneSubject}>{subject}</span>
      {moneyChange !== undefined && <MoneyChange amount={moneyChange} />}
    </>
  );
}
