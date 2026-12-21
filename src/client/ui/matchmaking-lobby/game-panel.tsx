import type { GameBeingCreated } from "@/shared-types/matchmaking-lobby/lobby-state";
import styles from "./matchmaking-lobby.module.scss";
import { PlayerAvatar } from "./player-avatar";

// One game that is waiting to start: who is hosting, who has joined, and the one thing this player
// can do about it. Everybody sees the same panel; only the action at the bottom differs.
export function GamePanel({
  game,
  playerId,
  isConnected,
  onJoinGame,
  onLeaveGame,
  onStartGame,
}: {
  game: GameBeingCreated;
  playerId: string;
  isConnected: boolean;
  onJoinGame(): void;
  onLeaveGame(): void;
  onStartGame(): void;
}) {
  const { creator: host, players } = game;
  const isHost = host.id === playerId;
  const hasJoined = players.some(({ id }) => id === playerId);
  const joinedPlayers = players.filter(({ id }) => id !== host.id);
  const titleId = `game-${game.id}`;

  return (
    <article className={styles.gamePanel} aria-labelledby={titleId}>
      <header className={styles.host}>
        <PlayerAvatar playerName={host.name} />
        <div className={styles.hostWords}>
          <h2 id={titleId} className={styles.gamePanelTitle}>
            {host.name}&rsquo;s game
          </h2>
          <p className={styles.hostTag}>{isHost ? "You are the host" : "Host"}</p>
        </div>
      </header>

      {joinedPlayers.length === 0 ? (
        <p className={styles.nobodyJoined}>Nobody else has joined yet</p>
      ) : (
        <ul className={styles.joinedPlayers} aria-label="Players who have joined">
          {joinedPlayers.map((player) => (
            <li key={player.id}>
              <PlayerAvatar playerName={player.name} />
              <span>
                {player.name}
                {player.id === playerId && " (you)"}
              </span>
            </li>
          ))}
        </ul>
      )}

      {!hasJoined && (
        <button
          type="button"
          data-emphasis="neon"
          className={styles.gameAction}
          aria-label={`Join ${host.name}’s game`}
          disabled={!isConnected}
          onClick={onJoinGame}
        >
          Join game
        </button>
      )}
      {isHost && (
        <button
          type="button"
          data-emphasis="neon"
          className={styles.gameAction}
          disabled={!isConnected}
          onClick={onStartGame}
        >
          Start game
        </button>
      )}
      {hasJoined && !isHost && (
        <p className={styles.waitingMessage}>Waiting for {host.name} to start</p>
      )}
      {hasJoined && (
        <button
          type="button"
          className={styles.leaveButton}
          disabled={!isConnected}
          onClick={onLeaveGame}
        >
          {isHost ? "Cancel game" : "Leave game"}
        </button>
      )}
    </article>
  );
}
