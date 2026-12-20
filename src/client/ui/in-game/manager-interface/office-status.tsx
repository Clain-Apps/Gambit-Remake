import { useOffice } from "./office-context";
import styles from "./office-scene.module.scss";

const runningLowSeconds = 15;

// Money, time and who is ready: the strip along the top of the office, always in view.
export function OfficeStatus({ onSetReady }: { onSetReady(isReady: boolean): void }) {
  const { gameView, openPage } = useOffice();
  const { playerId, players, office, managerOptionsSecondsRemaining } = gameView;
  const { remaining, capacity } = office.personalTime;
  const you = players.find(({ id }) => id === playerId);
  const isReady = you?.isReady ?? false;
  const otherManagers = players.filter(({ id }) => id !== playerId);

  return (
    <section className={styles.officeStatus} aria-labelledby="office-status-title">
      <h2 id="office-status-title" className="visually-hidden">
        Manager options
      </h2>

      <p className={styles.statusItem}>
        <BanknoteIcon />
        <span className="visually-hidden">Cash:</span>
        <strong>${office.money}</strong>
      </p>

      <button
        type="button"
        className={styles.statusButton}
        aria-label={`My Time: ${remaining} of ${capacity} free`}
        onClick={() => openPage({ name: "my-actions" })}
      >
        My Time {remaining}/{capacity}
      </button>

      <p
        className={styles.statusItem}
        data-running-low={managerOptionsSecondsRemaining <= runningLowSeconds || undefined}
      >
        <span className="visually-hidden">Time left:</span>
        <span className={styles.timer}>{formatClock(managerOptionsSecondsRemaining)}</span>
      </p>

      {!office.hasGivenUp && (
        <button
          type="button"
          className={styles.readyButton}
          aria-pressed={isReady}
          onClick={() => onSetReady(!isReady)}
        >
          <span className={styles.readyBox} aria-hidden="true">
            {isReady ? "✓" : ""}
          </span>
          Ready
        </button>
      )}

      <ul className={styles.rivalLamps} aria-label="Other managers">
        {otherManagers.map((manager) => {
          const state = manager.hasGivenUp ? "given-up" : manager.isReady ? "ready" : "not-ready";
          return (
            <li key={manager.id} className={styles.rivalLamp} data-state={state}>
              <span className={styles.lampShade} aria-hidden="true" />
              <span className={styles.lampName}>{manager.name}</span>
              <span className={styles.lampState}>
                {manager.hasGivenUp ? "has given up" : manager.isReady ? "ready" : "not ready"}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function BanknoteIcon() {
  return (
    <svg className={styles.statusIcon} viewBox="0 0 32 20" aria-hidden="true">
      <rect x="1" y="3" width="30" height="16" fill="none" stroke="currentColor" strokeWidth="2" />
      <rect x="4" y="1" width="24" height="2" fill="currentColor" />
      <circle cx="16" cy="11" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
