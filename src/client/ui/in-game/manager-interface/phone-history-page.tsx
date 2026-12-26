import type { ActivityEntry } from "@/shared-types/game/activity";
import styles from "./desk/object-face.module.scss";
import { PhoneLine } from "./desk/phone";
import { listPhoneHistory } from "./desk/phone-subjects";
import interfaceStyles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";

// Everything that ever came in on the phone, in the same order as on the desk. A line opens to say
// what happened.
export function PhoneHistoryPage() {
  const history = listPhoneHistory(useOffice().gameView);

  return (
    <>
      <PageTitle isHidden>Phone</PageTitle>
      {history.length === 0 && <p className={styles.phoneLine}>No messages</p>}
      <ul className={styles.phoneLines} aria-label="Everything that happened to you, newest first">
        {history.map(({ entry, isUrgent }) => (
          <li key={entry.id}>
            <details>
              <summary className={styles.phoneLine} data-urgent={isUrgent || undefined}>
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
