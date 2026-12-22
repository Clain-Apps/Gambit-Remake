import { useEffect, useRef, useState } from "react";
import type { ActivityEntry } from "@/shared-types/game/activity";
import styles from "./manager-interface.module.scss";
import { MoneyChange } from "./money-change";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";

// How close to the end still counts as reading the latest entry.
const endTolerancePixels = 24;

// Everything that ever came in on the phone, oldest first.
export function PhoneHistoryPage() {
  const { activity } = useOffice().gameView.office;
  const listReference = useRef<HTMLOListElement>(null);
  const isReadingLatest = useRef(true);
  const [hasUnseenEntries, setHasUnseenEntries] = useState(false);
  const latestId = activity.at(-1)?.id;

  function jumpToLatest(): void {
    const list = listReference.current;
    if (list !== null) list.scrollTop = list.scrollHeight;
    isReadingLatest.current = true;
    setHasUnseenEntries(false);
  }

  function handleScroll(): void {
    const list = listReference.current;
    // A hidden page has no height, and reports a position that means nothing.
    if (list === null || list.clientHeight === 0) return;
    isReadingLatest.current =
      list.scrollHeight - list.scrollTop - list.clientHeight < endTolerancePixels;
    if (isReadingLatest.current) setHasUnseenEntries(false);
  }

  // New entries only move the list for somebody who was already at its end.
  useEffect(() => {
    const list = listReference.current;
    if (list === null) return;
    if (isReadingLatest.current) list.scrollTop = list.scrollHeight;
    else setHasUnseenEntries(true);
  }, [latestId]);

  return (
    <>
      <PageTitle isHidden>Phone</PageTitle>
      {activity.length === 0 && <p>Nothing has happened yet.</p>}
      <ol
        ref={listReference}
        className={styles.activityList}
        onScroll={handleScroll}
        tabIndex={0}
        aria-label="Everything that happened to you, oldest first"
      >
        {activity.map((entry, index) => (
          <ActivityLine
            key={entry.id}
            entry={entry}
            isFirstOfWeek={entry.weekNumber !== activity[index - 1]?.weekNumber}
          />
        ))}
      </ol>
      <button type="button" className={styles.jumpToLatest} onClick={jumpToLatest}>
        {hasUnseenEntries ? "Jump to latest (new) ↓" : "Jump to latest ↓"}
      </button>
    </>
  );
}

function ActivityLine({
  entry,
  isFirstOfWeek = false,
}: {
  entry: ActivityEntry;
  isFirstOfWeek?: boolean;
}) {
  const { openPage } = useOffice();
  const { subject, moneyChange, message, people, alert } = entry;

  return (
    <li className={styles.activityLine} data-kind={entry.kind}>
      {isFirstOfWeek && <strong className={styles.weekDivider}>Week {entry.weekNumber}</strong>}
      <span className={styles.activityText}>
        <strong className={styles.activitySubject}>
          {subject}
          {moneyChange !== undefined && <MoneyChange amount={moneyChange} />}
        </strong>
        {message}
        {alert === "lender-threat" && (
          <button
            type="button"
            className={styles.personButton}
            onClick={() => openPage({ name: "loan-shark" })}
          >
            Loan Shark
          </button>
        )}
        {people.length > 0 && (
          <span className={styles.peopleButtons}>
            {people.map((person) => (
              <PersonButton key={person.id} {...person} />
            ))}
          </span>
        )}
      </span>
    </li>
  );
}
