import type { RefObject } from "react";
import type { GameBeingCreated } from "@/shared-types/matchmaking-lobby/lobby-state";
import styles from "./game-panel.module.scss";
import buttonStyles from "./lobby-buttons.module.scss";

// A game before it starts. Its host can start or cancel it, a player who has joined can leave it, and
// anybody else can join it.
export function GamePanel({
  game,
  playerId,
  isConnected,
  headingReference,
  onJoinGame,
  onLeaveGame,
  onStartGame,
}: {
  game: GameBeingCreated;
  playerId: string;
  isConnected: boolean;
  headingReference: RefObject<HTMLHeadingElement | null> | undefined;
  onJoinGame(): void;
  onLeaveGame(): void;
  onStartGame(): void;
}) {
  const isHost = game.creator.id === playerId;
  const hasJoined = game.players.some(({ id }) => id === playerId);
  const gameName = `${game.creator.name}’s game`;

  return (
    <article className={styles.gamePanel} aria-label={gameName}>
      <h2 ref={headingReference} tabIndex={-1} className={styles.gameName}>
        {gameName}
      </h2>
      <h3 className={styles.rosterHeading}>Joined players</h3>
      <ul className={styles.roster}>
        {game.players.map((player) => (
          <li key={player.id}>
            <span className={styles.playerName}>
              {player.name}
              {player.id === playerId && !isHost && " (you)"}
            </span>
            {player.id === game.creator.id && <span className={styles.hostBadge}>HOST</span>}
          </li>
        ))}
      </ul>

      <div className={styles.actions}>
        {isHost && (
          <>
            <button
              type="button"
              className={buttonStyles.outlineButton}
              disabled={!isConnected}
              onClick={onLeaveGame}
            >
              Cancel
            </button>
            <button
              type="button"
              className={buttonStyles.neonButton}
              disabled={!isConnected}
              onClick={onStartGame}
            >
              Start
            </button>
          </>
        )}
        {hasJoined && !isHost && (
          <button
            type="button"
            className={`${buttonStyles.outlineButton} ${styles.leaveButton}`}
            disabled={!isConnected}
            onClick={onLeaveGame}
          >
            Leave
          </button>
        )}
        {!hasJoined && (
          <button
            type="button"
            className={buttonStyles.neonButton}
            aria-label={`Join ${gameName}`}
            disabled={!isConnected}
            onClick={onJoinGame}
          >
            Join
          </button>
        )}
      </div>
    </article>
  );
}
