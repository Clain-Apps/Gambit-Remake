import { GamePicture } from "@/client/ui/game-picture";
import { useOffice } from "./office-context";
import styles from "./office-status.module.scss";
import { officeIcons } from "./pictures/office-pictures";

const runningLowSeconds = 15;

// Time, money, your own time and who is ready: the strip along the top of the office, always in view.
export function OfficeStatus({ onSetReady }: { onSetReady(isReady: boolean): void }) {
  const { gameView, openPage } = useOffice();
  const { playerId, players, office, managerOptionsSecondsRemaining } = gameView;
  const { remaining, capacity } = office.personalTime;
  const isReady = players.find(({ id }) => id === playerId)?.isReady ?? false;
  const otherManagers = players.filter(({ id }) => id !== playerId);

  return (
    <section className={styles.officeStatus} aria-labelledby="office-status-title">
      <h2 id="office-status-title" className="visually-hidden">
        Manager options
      </h2>

      <div className={styles.yourLine}>
        <p
          className={styles.timer}
          data-running-low={managerOptionsSecondsRemaining <= runningLowSeconds || undefined}
        >
          <span className="visually-hidden">Time left: </span>
          {formatClock(managerOptionsSecondsRemaining)}
        </p>
        <p>
          <span className="visually-hidden">Cash: </span>${office.money}
        </p>
        <button
          type="button"
          aria-label={`Manager: ${remaining} of ${capacity} actions left`}
          onClick={() => openPage({ name: "my-actions" })}
        >
          Manager {remaining}/{capacity}
        </button>
        {!office.hasGivenUp && (
          <button
            type="button"
            className={styles.readyButton}
            aria-pressed={isReady}
            onClick={() => onSetReady(!isReady)}
          >
            {isReady ? "Ready ✓" : "Ready"}
          </button>
        )}
      </div>

      <div className={styles.othersLine}>
        <ul className={styles.rivalLamps} aria-label="Other managers">
          {otherManagers.map((manager) => {
            const state = manager.hasGivenUp ? "gave up" : manager.isReady ? "ready" : "not ready";
            return (
              <li key={manager.id} className={styles.rivalLamp} data-state={state}>
                <GamePicture
                  image={state === "ready" ? officeIcons.lampOn : officeIcons.lampOff}
                  className={styles.lamp}
                />
                <span className={styles.lampName}>{manager.name}</span>
                <span className={styles.lampState}>{state}</span>
              </li>
            );
          })}
        </ul>
        {!office.hasGivenUp && (
          <button
            type="button"
            className={styles.giveUpButton}
            onClick={() => openPage({ name: "order", abilityName: "give-up" })}
          >
            Give Up
          </button>
        )}
      </div>
    </section>
  );
}

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
