import type { RefObject } from "react";
import type { GameBeingCreated } from "@/shared-types/matchmaking-lobby/lobby-state";
import styles from "./matchmaking-lobby.module.scss";
import { PlayerAvatar } from "./player-avatar";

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
    <div className={styles.joinedGame}>
      <h2 ref={headingReference} tabIndex={-1} className={styles.stageTitle}>
        {isHost ? "Your game" : `${game.creator.name}’s game`}
      </h2>

      <ul className={styles.roster} aria-label="Players in this game">
        {game.players.map((player) => (
          <li key={player.id}>
            <PlayerAvatar playerName={player.name} />
            <span className={styles.rosterName}>
              {player.name}
              {player.id === playerId && " (you)"}
            </span>
            {player.id === game.creator.id && <span className={styles.hostTag}>Host</span>}
          </li>
        ))}
      </ul>

      {isHost ? (
        <button
          type="button"
          data-emphasis="neon"
          className={styles.mainButton}
          disabled={!isConnected}
          onClick={onStartGame}
        >
          Start game
        </button>
      ) : (
        <p className={styles.waitingMessage}>Waiting for {game.creator.name} to start the game…</p>
      )}

      <button
        type="button"
        className={styles.leaveButton}
        disabled={!isConnected}
        onClick={onLeaveGame}
      >
        {isHost ? "Cancel game" : "Leave game"}
      </button>
    </div>
  );
}
