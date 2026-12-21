import { GamePicture } from "@/client/ui/game-picture";
import { useOffice } from "./office-context";
import styles from "./office-scene.module.scss";
import { officeIcons } from "./pictures/office-pictures";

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
        <GamePicture image={officeIcons.money} className={styles.statusIcon} />
        <span className="visually-hidden">Cash:</span>
        <strong>${office.money}</strong>
      </p>

      <button
        type="button"
        className={styles.statusButton}
        aria-label={`My Time: ${remaining} of ${capacity} free`}
        onClick={() => openPage({ name: "my-actions" })}
      >
        <GamePicture image={officeIcons.myActions} className={styles.statusIcon} />
        My Time {remaining}/{capacity}
      </button>

      <p
        className={styles.statusItem}
        data-running-low={managerOptionsSecondsRemaining <= runningLowSeconds || undefined}
      >
        <GamePicture image={officeIcons.stopwatch} className={styles.statusIcon} />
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
              <GamePicture
                image={state === "ready" ? officeIcons.lampOn : officeIcons.lampOff}
                className={styles.lamp}
              />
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
