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

const linesOnScreen = 12;

// The latest from the phone, newest first. Picking it up shows everything.
export function Phone() {
  const { activity, money } = useOffice().gameView.office;
  const { urgent, hiddenUrgentCount, ordinary } = pickPhoneSubjects(activity, linesOnScreen);
  const isUrgent = urgent.length > 0;
  // Buzzes for a new one, and not again as older ones are read.
  useVibration(Math.max(0, ...urgent.map(({ id }) => id)));

  return (
    <DeskObject
      image={deskPictures.telephone}
      className={`${deskStyles.phone} ${isUrgent ? deskStyles.vibratingPhone : ""}`}
      label={"Phone, cash $" + money + ", message history"}
      page={{ name: "phone-history" }}
    >
      <div className={styles.face}>
        <span className={deskStyles.balance} data-long={String(money).length > 5}>
          ${money}
        </span>
        <span className={deskStyles.messages}>
          {isUrgent
            ? urgent.length + hiddenUrgentCount + " urgent"
            : ordinary.length
              ? "Messages"
              : "No messages"}
        </span>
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
