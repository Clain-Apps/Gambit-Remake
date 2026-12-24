import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import styles from "./in-game.module.scss";

const victoryDescriptions = {
  wealth: "a Wealth Victory",
  sinister: "a Sinister Victory",
  domination: "a Domination Victory",
  default: "being the last manager standing",
};

export function GameOver({
  gameView,
  onReturnToLobby,
}: {
  gameView: PlayerGameView;
  onReturnToLobby(): void;
}) {
  const { victory, weekNumber, office } = gameView;
  const finalActivity = office.activity.filter((entry) => entry.weekNumber === weekNumber);

  return (
    <section className={styles.stageSheet}>
      <h2>Game over</h2>
      {victory === null ? (
        <p>The game ended without a winner.</p>
      ) : (
        <p>
          <strong>{victory.playerName}</strong> won by {victoryDescriptions[victory.kind]}.
        </p>
      )}
      <p>You finished with ${office.money}.</p>
      <button type="button" data-emphasis="primary" onClick={onReturnToLobby}>
        Back to the lobby
      </button>
      {finalActivity.length > 0 && (
        <>
          <h3>Your last week</h3>
          <ul>
            {finalActivity.map((entry) => (
              <li key={entry.id}>{entry.message}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
