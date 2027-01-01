import { useEffect } from "react";
import { ArtPlaceholder } from "@/client/ui/art-placeholder";
import { playInterfaceSound } from "@/client/ui/interface-sounds/interface-sounds";
import type { ActivityEntry } from "@/shared-types/game/activity";
import { MoneyChange } from "../money-change";
import { useOffice } from "../office-context";
import { deskPictures } from "../pictures/office-pictures";
import { DeskObject } from "./desk-object";
import { MessageIcon } from "./message-icon";
import deskStyles from "./desk.module.scss";
import styles from "./object-face.module.scss";
import { pickPhoneSubjects, readSeverity } from "./phone-subjects";

const linesOnScreen = 10;

// The latest from the phone, newest first. Picking it up shows everything.
export function Phone() {
  const { activity, money } = useOffice().gameView.office;
  const { urgent, hiddenUrgentCount, ordinary } = pickPhoneSubjects(activity, linesOnScreen);
  const isUrgent = urgent.length > 0;
  // Buzzes for a new one, and not again as older ones are read.
  useVibration(Math.max(0, ...urgent.map(({ id }) => id)));

  return (
    <DeskObject
      image={deskPictures.phone}
      className={isUrgent ? deskStyles.vibratingPhone : ""}
      label={"Phone, cash $" + money + ", message history"}
      page={{ name: "phone-history" }}
    >
      <div className={styles.face}>
        <div className={styles.phoneScreen}>
          <p className={styles.phoneBalance} data-long={String(money).length > 5}>
            ${money}
          </p>
          <ul className={styles.phoneLines} aria-label="Latest on the phone">
            {urgent.map((entry) => (
              <li key={entry.id} className={styles.phoneLine} {...describeLine(entry)}>
                <PhoneLine entry={entry} />
              </li>
            ))}
            {hiddenUrgentCount > 0 && (
              <li className={styles.phoneLine} data-severity="critical" data-unread>
                {hiddenUrgentCount} more urgent
              </li>
            )}
            {ordinary.map((entry) => (
              <li key={entry.id} className={styles.phoneLine} {...describeLine(entry)}>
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

// Heard once for each new critical message. The phone in the player's own hand buzzes along where the
// browser can do that, which it refuses until the page has been touched.
function useVibration(newestUnreadCriticalId: number): void {
  useEffect(() => {
    if (newestUnreadCriticalId === 0) return;
    playInterfaceSound("phone-buzz");
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([170, 80, 170, 80, 170]);
  }, [newestUnreadCriticalId]);
}

// How the line is coloured, and whether it still flashes.
export function describeLine(entry: ActivityEntry) {
  return { "data-severity": readSeverity(entry), "data-unread": !entry.isRead || undefined };
}

export function PhoneLine({ entry }: { entry: ActivityEntry }) {
  const { subject, moneyChange, topic } = entry;
  const severity = readSeverity(entry);
  return (
    <>
      {severity !== undefined && (
        <ArtPlaceholder
          name={severity === "critical" ? "!" : "?"}
          className={styles.severityIcon}
        />
      )}
      <MessageIcon topic={topic} />
      <span className={styles.phoneSubject}>{subject}</span>
      {moneyChange !== undefined && <MoneyChange amount={moneyChange} />}
    </>
  );
}
