import type { GameBeingCreated } from "@/shared-types/matchmaking-lobby/lobby-state";
import styles from "./matchmaking-lobby.module.scss";

type GamesBeingCreatedProperties = {
  gamesBeingCreated: GameBeingCreated[];
  playerId: string;
  onCreateGame(): void;
  onJoinGame(gameId: string): void;
  onLeaveGame(): void;
  onStartGame(): void;
};

export function GamesBeingCreated({
  gamesBeingCreated,
  playerId,
  onCreateGame,
  onJoinGame,
  onLeaveGame,
  onStartGame,
}: GamesBeingCreatedProperties) {
  const joinedGame = gamesBeingCreated.find((game) =>
    game.players.some((player) => player.id === playerId),
  );

  return (
    <af-panel className={styles.gamesBeingCreated}>
      <af-heading level="2">Games</af-heading>

      {joinedGame === undefined ? (
        <button type="button" data-emphasis="primary" onClick={onCreateGame}>
          Create game
        </button>
      ) : (
        <JoinedGame
          game={joinedGame}
          playerId={playerId}
          onLeaveGame={onLeaveGame}
          onStartGame={onStartGame}
        />
      )}

      {gamesBeingCreated.length === 0 ? (
        <p className={styles.emptyMessage}>No games yet. Create one and invite a rival.</p>
      ) : (
        <ul className={styles.lobbyList}>
          {gamesBeingCreated.map((game) => (
            <li key={game.id} className={styles.gameListItem}>
              <span>
                {game.creator.name}&rsquo;s game
                <span className={styles.playerCount}>
                  {game.players.length} {game.players.length === 1 ? "player" : "players"}
                </span>
              </span>
              {joinedGame === undefined && (
                <button type="button" onClick={() => onJoinGame(game.id)}>
                  Join
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </af-panel>
  );
}

function JoinedGame({
  game,
  playerId,
  onLeaveGame,
  onStartGame,
}: {
  game: GameBeingCreated;
  playerId: string;
  onLeaveGame(): void;
  onStartGame(): void;
}) {
  const isCreator = game.creator.id === playerId;

  return (
    <af-panel tone="accent">
      <af-heading level="3">{isCreator ? "Your game" : `${game.creator.name}'s game`}</af-heading>
      <ul className={styles.lobbyList}>
        {game.players.map((player) => (
          <li key={player.id}>
            {player.name}
            {player.id === game.creator.id && " (creator)"}
          </li>
        ))}
      </ul>
      {isCreator && (
        <button type="button" data-emphasis="primary" onClick={onStartGame}>
          Start game
        </button>
      )}
      <button type="button" onClick={onLeaveGame}>
        {isCreator ? "Cancel game" : "Leave game"}
      </button>
    </af-panel>
  );
}
