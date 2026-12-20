import type { RefObject } from "react";
import type { GameBeingCreated } from "@/shared-types/matchmaking-lobby/lobby-state";
import styles from "./matchmaking-lobby.module.scss";

// The game the player is in, before it starts. Only its creator, the host, can start or cancel it.
export function JoinedGame({
  game,
  playerId,
  isConnected,
  headingReference,
  onLeaveGame,
  onStartGame,
}: {
  game: GameBeingCreated;
  playerId: string;
  isConnected: boolean;
  headingReference: RefObject<HTMLHeadingElement | null>;
  onLeaveGame(): void;
  onStartGame(): void;
}) {
  const isHost = game.creator.id === playerId;

  return (
    <div className={styles.games}>
      <div className={styles.sectionHeading}>
        <h2 ref={headingReference} tabIndex={-1}>
          {isHost ? "Your game" : "Game roster"}
        </h2>
        <button
          type="button"
          className={styles.textButton}
          disabled={!isConnected}
          onClick={onLeaveGame}
        >
          {isHost ? "Cancel game" : "Leave game"}
        </button>
      </div>

      <ul className={styles.roster} aria-label="Players in this game">
        {game.players.map((player) => (
          <li key={player.id}>
            {player.name}
            {player.id === game.creator.id && <span className={styles.rosterTag}> (host)</span>}
            {player.id === playerId && <span className={styles.rosterTag}> (you)</span>}
          </li>
        ))}
      </ul>

      {isHost ? (
        <button
          type="button"
          data-emphasis="primary"
          className={styles.primaryButton}
          disabled={!isConnected}
          onClick={onStartGame}
        >
          Start game →
        </button>
      ) : (
        <p className={styles.waitingMessage}>Waiting for {game.creator.name} to start the game…</p>
      )}
    </div>
  );
}
