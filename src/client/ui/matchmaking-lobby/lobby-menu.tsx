import { GamePicture } from "@/client/ui/game-picture";
import { neonFistPicture } from "./lobby-pictures";
import styles from "./matchmaking-lobby.module.scss";

// The name of the game, who is playing, and the way out. While there are games to join, joining one
// is the main thing to do, so creating a game moves here from the middle of the screen.
export function LobbyMenu({
  playerName,
  isConnected,
  showCreateGame,
  onCreateGame,
  onExit,
}: {
  playerName: string;
  isConnected: boolean;
  showCreateGame: boolean;
  onCreateGame(): void;
  onExit(): void;
}) {
  return (
    <header className={styles.lobbyMenu}>
      <div className={styles.gameName}>
        <GamePicture image={neonFistPicture} className={styles.neonFist} />
        <h1 className={styles.gameTitle}>Gambit</h1>
      </div>

      <p role="status" className={styles.playingAs}>
        <span className={styles.connectionLight} data-connected={isConnected} />
        {isConnected ? (
          <>
            Playing as <strong>{playerName}</strong>
          </>
        ) : (
          "Reconnecting…"
        )}
      </p>

      <div className={styles.menuButtons}>
        {showCreateGame && (
          <button
            type="button"
            className={styles.menuCreateButton}
            disabled={!isConnected}
            onClick={onCreateGame}
          >
            Create game
          </button>
        )}
        <button
          type="button"
          className={styles.exitButton}
          aria-label="Exit to the front door, where you can change your name"
          disabled={!isConnected}
          onClick={onExit}
        >
          ← Exit
        </button>
      </div>
    </header>
  );
}
