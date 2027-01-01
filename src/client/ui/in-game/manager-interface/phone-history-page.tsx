import { createRandomId } from "@/client/server-communications/create-random-id";
import type { ActivityEntry } from "@/shared-types/game/activity";
import styles from "./desk/object-face.module.scss";
import { describeLine, PhoneLine } from "./desk/phone";
import { listPhoneHistory } from "./desk/phone-subjects";
import interfaceStyles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";

// Everything that ever came in on the phone, in the same order as on the desk. A line opens to say
// what happened.
export function PhoneHistoryPage() {
  const { gameView, sendDecision } = useOffice();
  const history = listPhoneHistory(gameView.office.activity);

  function read({ id, isRead }: ActivityEntry): void {
    if (!isRead) void sendDecision({ kind: "read-message", messageId: id }, createRandomId());
  }

  return (
    <>
      <PageTitle isHidden>Phone</PageTitle>
      <p className={styles.phoneBalance}>Cash ${gameView.office.money}</p>
      {history.length === 0 && <p className={styles.phoneLine}>No messages</p>}
      <ul className={styles.phoneLines} aria-label="Everything that happened to you, newest first">
        {history.map((entry) => (
          <li key={entry.id}>
            <details onToggle={({ currentTarget }) => currentTarget.open && read(entry)}>
              <summary className={styles.phoneLine} {...describeLine(entry)}>
                <PhoneLine entry={entry} />
              </summary>
              <WhatHappened entry={entry} />
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}

function WhatHappened({ entry: { weekNumber, message, people, alert } }: { entry: ActivityEntry }) {
  const { openPage } = useOffice();

  return (
    <div className={styles.phoneMessage}>
      Week {weekNumber}. {message}
      {alert === "lender-threat" && (
        <button
          type="button"
          className={interfaceStyles.personButton}
          onClick={() => openPage({ name: "loan-shark" })}
        >
          Loan Shark
        </button>
      )}
      {alert === "lawsuit" && (
        <button
          type="button"
          className={interfaceStyles.personButton}
          onClick={() => openPage({ name: "evidence" })}
        >
          Evidence and lawsuits
        </button>
      )}
      {alert === "victory-attempt" && (
        <button
          type="button"
          className={interfaceStyles.personButton}
          onClick={() => openPage({ name: "how-to-win" })}
        >
          How to Win
        </button>
      )}
      {people.length > 0 && (
        <span className={interfaceStyles.peopleButtons}>
          {people.map((person) => (
            <PersonButton key={person.id} {...person} />
          ))}
        </span>
      )}
    </div>
  );
}
