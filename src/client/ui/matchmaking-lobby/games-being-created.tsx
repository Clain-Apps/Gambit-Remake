import { useEffect, useRef } from "react";
import type { GameBeingCreated } from "@/shared-types/matchmaking-lobby/lobby-state";
import { JoinedGame } from "./joined-game";
import styles from "./matchmaking-lobby.module.scss";
import { PlayerAvatar } from "./player-avatar";

type GamesBeingCreatedProperties = {
  gamesBeingCreated: GameBeingCreated[];
  joinedGame: GameBeingCreated | undefined;
  playerId: string;
  isConnected: boolean;
  onCreateGame(): void;
  onJoinGame(gameId: string): void;
  onLeaveGame(): void;
  onStartGame(): void;
};

// The middle of the lobby, which always offers one main thing to do: create a game when there are
// none, join one when there are, or once the player is in a game, get it started.
export function GamesBeingCreated({
  gamesBeingCreated,
  joinedGame,
  playerId,
  isConnected,
  onCreateGame,
  onJoinGame,
  onLeaveGame,
  onStartGame,
}: GamesBeingCreatedProperties) {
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

  if (gamesBeingCreated.length === 0) {
    return (
      <div className={styles.noGames}>
        <h2 ref={headingReference} tabIndex={-1} className={styles.stageTitle}>
          Start a game
        </h2>
        <p className={styles.stageText}>
          Nobody has a game open. Create one and other players can join you.
        </p>
        <button
          type="button"
          data-emphasis="neon"
          className={styles.mainButton}
          disabled={!isConnected}
          onClick={onCreateGame}
        >
          Create game
        </button>
      </div>
    );
  }

  return (
    <>
      <h2 ref={headingReference} tabIndex={-1} className={styles.stageTitle}>
        Join a game
      </h2>
      <ul className={styles.openGames}>
        {gamesBeingCreated.map((game) => {
          const gameName = `${game.creator.name}’s game`;
          return (
            <li key={game.id} className={styles.openGame}>
              <h3 className={styles.openGameName}>{gameName}</h3>
              <div className={styles.openGamePlayers}>
                {game.players.slice(0, 6).map((player) => (
                  <PlayerAvatar key={player.id} playerName={player.name} />
                ))}
                <span>
                  {game.players.length} {game.players.length === 1 ? "player" : "players"} waiting
                </span>
              </div>
              <button
                type="button"
                data-emphasis="neon"
                className={styles.mainButton}
                aria-label={`Join ${gameName}`}
                disabled={!isConnected}
                onClick={() => onJoinGame(game.id)}
              >
                Join game
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
