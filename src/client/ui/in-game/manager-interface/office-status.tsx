import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";

// Time left, what you have to spend, and who is ready.
export function OfficeStatus({ onSetReady }: { onSetReady(isReady: boolean): void }) {
  const { gameView, openPage } = useOffice();
  const { playerId, players, office, weekNumber, managerOptionsSecondsRemaining } = gameView;
  const { remaining, capacity } = office.personalTime;
  const you = players.find(({ id }) => id === playerId);
  const otherManagers = players.filter(({ id }) => id !== playerId);

  return (
    <af-panel tone="muted">
      <af-heading level="2">Manager options</af-heading>
      <p className={styles.statusLine}>
        <span>
          Week <strong>{weekNumber}</strong>
        </span>
        <span>
          Time left: <strong>{managerOptionsSecondsRemaining}</strong> seconds
        </span>
        <span>
          Cash: <strong>${office.money}</strong>
        </span>
      </p>
      <div className={styles.buttonRow}>
        <button type="button" onClick={() => openPage({ name: "my-actions" })}>
          My Time: {remaining} of {capacity} free
        </button>
        {!office.hasGivenUp && (
          <button
            type="button"
            data-emphasis={you?.isReady ? undefined : "primary"}
            aria-pressed={you?.isReady ?? false}
            onClick={() => onSetReady(!you?.isReady)}
          >
            {you?.isReady ? "You are ready. Press to undo" : "Ready"}
          </button>
        )}
      </div>
      <ul className={styles.plainList} aria-label="Other managers">
        {otherManagers.map((manager) => (
          <li key={manager.id}>
            {manager.name}:{" "}
            {manager.hasGivenUp ? "has given up" : manager.isReady ? "ready" : "not ready"}
          </li>
        ))}
      </ul>
    </af-panel>
  );
}
