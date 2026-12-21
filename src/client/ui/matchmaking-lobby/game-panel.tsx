import type { GameBeingCreated } from "@/shared-types/matchmaking-lobby/lobby-state";
import styles from "./matchmaking-lobby.module.scss";
import { PlayerAvatar } from "./player-avatar";

// One game that is waiting to start: its host, who has joined, and what this player can do about it.
// Everybody sees the same panel; only the buttons differ. When there are several games to choose
// from, each is cut down to what is needed to choose.
export function GamePanel({
  game,
  playerId,
  isOneOfSeveral,
  isConnected,
  onJoinGame,
  onLeaveGame,
  onStartGame,
}: {
  game: GameBeingCreated;
  playerId: string;
  isOneOfSeveral: boolean;
  isConnected: boolean;
  onJoinGame(): void;
  onLeaveGame(): void;
  onStartGame(): void;
}) {
  const { creator: host, players } = game;
  const isHost = host.id === playerId;
  const hasJoined = players.some(({ id }) => id === playerId);
  const titleId = `game-${game.id}`;
  const playerCount = `${players.length} ${players.length === 1 ? "player" : "players"}`;

  return (
    <article
      className={styles.gamePanel}
      data-one-of-several={isOneOfSeveral}
      aria-labelledby={titleId}
    >
      <header className={styles.gamePanelHeader}>
        <h2 id={titleId}>{isHost ? "Your game" : `${host.name}’s game`}</h2>
        <p>{playerCount}</p>
      </header>

      {!isOneOfSeveral && (
        <ul className={styles.roster} aria-label="Players in this game">
          {players.map((player) => (
            <li key={player.id}>
              <PlayerAvatar playerName={player.name} />
              <span className={styles.rosterName}>
                {player.name}
                {player.id === playerId && " (you)"}
              </span>
              {player.id === host.id && <span className={styles.hostTag}>Host</span>}
            </li>
          ))}
        </ul>
      )}

      {hasJoined && !isHost && (
        <p className={styles.waitingMessage}>Waiting for {host.name} to start the game</p>
      )}

      <div className={styles.gamePanelButtons}>
        {hasJoined && (
          <button
            type="button"
            data-emphasis="secondary"
            disabled={!isConnected}
            onClick={onLeaveGame}
          >
            {isHost ? "Cancel" : "Leave game"}
          </button>
        )}
        {isHost && (
          <button type="button" data-emphasis="main" disabled={!isConnected} onClick={onStartGame}>
            Start game
          </button>
        )}
        {!hasJoined && (
          <button
            type="button"
            data-emphasis="main"
            aria-label={`Join ${host.name}’s game`}
            disabled={!isConnected}
            onClick={onJoinGame}
          >
            {isOneOfSeveral ? "Join" : "Join game"}
          </button>
        )}
      </div>
    </article>
  );
}
