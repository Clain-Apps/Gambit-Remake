import { useEffect, useRef } from "react";
import type { GameBeingCreated } from "@/shared-types/matchmaking-lobby/lobby-state";
import { JoinedGame } from "./joined-game";
import styles from "./matchmaking-lobby.module.scss";

type GamesBeingCreatedProperties = {
  gamesBeingCreated: GameBeingCreated[];
  playerId: string;
  isConnected: boolean;
  onCreateGame(): void;
  onJoinGame(gameId: string): void;
  onLeaveGame(): void;
  onStartGame(): void;
};

// The open games to join, or once the player is in one, that game's roster in their place.
export function GamesBeingCreated({
  gamesBeingCreated,
  playerId,
  isConnected,
  onCreateGame,
  onJoinGame,
  onLeaveGame,
  onStartGame,
}: GamesBeingCreatedProperties) {
  const joinedGame = gamesBeingCreated.find((game) =>
    game.players.some((player) => player.id === playerId),
  );
  const headingReference = useRef<HTMLHeadingElement>(null);
  const isInGame = joinedGame !== undefined;
  const wasInGame = useRef(isInGame);

  // The button that was pressed has gone, so focus moves to the heading of what replaced it.
  useEffect(() => {
    if (wasInGame.current === isInGame) return;
    wasInGame.current = isInGame;
    headingReference.current?.focus();
  }, [isInGame]);

  if (joinedGame !== undefined) {
    return (
      <JoinedGame
        game={joinedGame}
        playerId={playerId}
        isConnected={isConnected}
        headingReference={headingReference}
        onLeaveGame={onLeaveGame}
        onStartGame={onStartGame}
      />
    );
  }

  return (
    <div className={styles.games}>
      <div className={styles.sectionHeading}>
        <h2 ref={headingReference} tabIndex={-1}>
          Open games
        </h2>
        <button
          type="button"
          data-emphasis="primary"
          className={styles.primaryButton}
          disabled={!isConnected}
          onClick={onCreateGame}
        >
          + Create game
        </button>
      </div>

      {gamesBeingCreated.length === 0 ? (
        <p className={styles.emptyMessage}>No open games yet. Create one to get started.</p>
      ) : (
        <ul className={styles.openGames}>
          {gamesBeingCreated.map((game) => {
            const gameName = `${game.creator.name}’s game`;
            return (
              <li key={game.id} className={styles.openGame}>
                <p className={styles.openGameName}>
                  <strong>{gameName}</strong>
                  <span className={styles.playerCount}>
                    {game.players.length} {game.players.length === 1 ? "player" : "players"}
                  </span>
                </p>
                <button
                  type="button"
                  className={styles.joinButton}
                  aria-label={`Join ${gameName}`}
                  disabled={!isConnected}
                  onClick={() => onJoinGame(game.id)}
                >
                  Join →
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
