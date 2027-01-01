import { GamePicture } from "@/client/ui/game-picture";
import { formatClock } from "@/client/ui/in-game/format-clock";
import { useOffice } from "./office-context";
import styles from "./office-status.module.scss";
import { deskPictures } from "./pictures/office-pictures";

export function OfficeStatus({ onSetReady }: { onSetReady(isReady: boolean): void }) {
  const { gameView, openPage } = useOffice();
  const { playerId, players, office, managerOptionsSecondsRemaining, weekNumber } = gameView;
  const { remaining, capacity } = office.personalTime;
  const isReady = players.find(({ id }) => id === playerId)?.isReady ?? false;

  function cashPicture(money: number) {
    if (money >= 10000) return "safe";
    if (money >= 5000) return "briefcase";
    if (money >= 2000) return "pile";
    if (money >= 500) return "bundles";
    return money > 0 ? "notes" : "wallet";
  }
  const cash = cashPicture(office.money);
  return (
    <section className={styles.controls} aria-label="Manager options" data-cash={cash}>
      <div
        className={styles.clock}
        role="timer"
        data-running-low={managerOptionsSecondsRemaining <= 15}
      >
        <GamePicture image={deskPictures.clock} />
        <span>
          <span className="visually-hidden">Time left: </span>
          {formatClock(managerOptionsSecondsRemaining)}
        </span>
      </div>
      <button
        type="button"
        className={styles.calendar}
        onClick={() => openPage({ name: "schedule" })}
        aria-label={`Schedule, week ${weekNumber}`}
      >
        <GamePicture image={deskPictures.calendar} />
        <span>Week {weekNumber}</span>
      </button>
      <GamePicture image={deskPictures[cash]} className={styles.cash} />
      <button
        type="button"
        className={styles.whiskey}
        aria-label={`Manage your options: ${remaining} of ${capacity} actions left`}
        onClick={() => openPage({ name: "my-actions" })}
      >
        <GamePicture image={deskPictures.whiskey} />
        <span>
          Manage {remaining}/{capacity}
        </span>
      </button>
      <button
        type="button"
        className={styles.ashtray}
        disabled={office.hasGivenUp}
        aria-pressed={isReady}
        onClick={() => onSetReady(!isReady)}
      >
        <GamePicture image={deskPictures.ashtray} />
        <span>{office.hasGivenUp ? "Gave up" : isReady ? "✓ Ready" : "Ready?"}</span>
      </button>
      <ul className={styles.rivals} aria-label="Other managers">
        {players
          .filter((player) => player.id !== playerId)
          .map(({ id, name, isReady, hasGivenUp }) => {
            const state = hasGivenUp ? "gave up" : isReady ? "ready" : "not ready";
            return (
              <li key={id} title={`${name}: ${state}`} aria-label={`${name}: ${state}`}>
                {state === "ready" ? (
                  <GamePicture image={deskPictures.smoker} alt={`${name}: ready`} />
                ) : hasGivenUp ? (
                  "×"
                ) : (
                  name.slice(0, 1)
                )}
              </li>
            );
          })}
      </ul>
    </section>
  );
}
