import { useEffect, useRef, useState } from "react";
import type { ActivityEntry } from "@/shared-types/game/activity";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { PersonButton } from "./person-button";

const previewLength = 3;
// How close to the end still counts as reading the latest entry.
const endTolerancePixels = 24;

export function LatestActivity() {
  const { gameView, openPage } = useOffice();
  const latestEntries = gameView.office.activity.slice(-previewLength).reverse();

  return (
    <af-panel tone="muted">
      <af-heading level="3">Latest activity</af-heading>
      {latestEntries.length === 0 ? (
        <p>Nothing has happened yet.</p>
      ) : (
        <ul className={styles.plainList}>
          {latestEntries.map((entry) => (
            <ActivityLine key={entry.id} entry={entry} />
          ))}
        </ul>
      )}
      <button type="button" onClick={() => openPage({ name: "activity" })}>
        See all activity
      </button>
    </af-panel>
  );
}

export function ActivityPage() {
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
      <PageTitle>Activity</PageTitle>
      <p>Everything that happened to you, oldest first. Only you can see this.</p>
      {activity.length === 0 && <p>Nothing has happened yet.</p>}
      <ol
        ref={listReference}
        className={styles.activityList}
        onScroll={handleScroll}
        tabIndex={0}
        aria-label="Activity"
      >
        {activity.map((entry, index) => (
          <ActivityLine
            key={entry.id}
            entry={entry}
            isFirstOfWeek={entry.weekNumber !== activity[index - 1]?.weekNumber}
          />
        ))}
      </ol>
      <button type="button" onClick={jumpToLatest}>
        {hasUnseenEntries ? "Jump to latest (new activity)" : "Jump to latest"}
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
  return (
    <li data-kind={entry.kind}>
      {isFirstOfWeek && <strong className={styles.weekDivider}>Week {entry.weekNumber}</strong>}
      {entry.message}
      {entry.people.length > 0 && (
        <span className={styles.peopleButtons}>
          {entry.people.map((person) => (
            <PersonButton key={person.id} {...person} />
          ))}
        </span>
      )}
    </li>
  );
}
