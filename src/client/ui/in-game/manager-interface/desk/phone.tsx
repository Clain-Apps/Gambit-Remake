import { useEffect } from "react";
import { playInterfaceSound } from "@/client/ui/interface-sounds/interface-sounds";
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
  const isUrgent = urgent.length > 0;
  useVibration(urgent.map(({ id }) => id).join(" "));

  return (
    <DeskObject
      image={deskPictures.phone}
      className={`${deskStyles.phone} ${isUrgent ? deskStyles.vibratingPhone : ""}`}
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

// Heard once for everything urgent that comes in. The phone in the player's own hand buzzes along where
// the browser can do that, which it refuses until the page has been touched.
function useVibration(urgentMessages: string): void {
  useEffect(() => {
    if (urgentMessages === "") return;
    playInterfaceSound("phone-buzz");
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([170, 80, 170, 80, 170]);
  }, [urgentMessages]);
}

export function PhoneLine({ entry: { subject, moneyChange } }: { entry: ActivityEntry }) {
  return (
    <>
      <span className={styles.phoneSubject}>{subject}</span>
      {moneyChange !== undefined && <MoneyChange amount={moneyChange} />}
    </>
  );
}
