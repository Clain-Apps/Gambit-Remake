import { GamePicture } from "@/client/ui/game-picture";
import { formatClock } from "@/client/ui/in-game/format-clock";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { useOffice } from "./office-context";
import styles from "./office-status.module.scss";
import { officeIcons } from "./pictures/office-pictures";

const runningLowSeconds = 15;

// Time, money, your own time and who is ready: one line along the top of the office, always in view.
export function OfficeStatus({
  onSetReady,
  onStopGame,
}: {
  onSetReady(isReady: boolean): void;
  onStopGame(): void;
}) {
  const { gameView, openPage } = useOffice();
  const { playerId, players, office, managerOptionsSecondsRemaining } = gameView;
  const { remaining, capacity } = office.personalTime;
  const isReady = players.find(({ id }) => id === playerId)?.isReady ?? false;

  return (
    <section className={styles.officeStatus} aria-labelledby="office-status-title">
      <h2 id="office-status-title" className="visually-hidden">
        Manager options
      </h2>

      {gameView.isHost && (
        <button
          type="button"
          className={styles.stopButton}
          aria-label="Stop game"
          title="Stop game"
          onClick={onStopGame}
        >
          ✕
        </button>
      )}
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
      <RivalLamps rivals={players.filter(({ id }) => id !== playerId)} />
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
    </section>
  );
}

// One lamp for each rival: lit when they are ready, dark while they think, faint when they gave up.
function RivalLamps({ rivals }: { rivals: PlayerGameView["players"] }) {
  if (rivals.length === 0) return null;
  return (
    <ul className={styles.rivalLamps} aria-label="Other managers">
      {rivals.map(({ id, name, isReady, hasGivenUp }) => {
        const state = hasGivenUp ? "gave up" : isReady ? "ready" : "not ready";
        return (
          <li key={id} title={`${name}: ${state}`} data-state={state}>
            <GamePicture
              image={state === "ready" ? officeIcons.lampOn : officeIcons.lampOff}
              alt={`${name}: ${state}`}
              className={styles.lamp}
            />
          </li>
        );
      })}
    </ul>
  );
}
