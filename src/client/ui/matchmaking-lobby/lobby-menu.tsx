import { GamePicture } from "@/client/ui/game-picture";
import { neonFistPicture } from "./lobby-pictures";
import styles from "./matchmaking-lobby.module.scss";

// The name of the game. While there are games to join, joining one is the main thing to do, so
// creating a game moves here from the middle of the screen.
export function LobbyMenu({
  isConnected,
  showCreateGame,
  onCreateGame,
}: {
  isConnected: boolean;
  showCreateGame: boolean;
  onCreateGame(): void;
}) {
  return (
    <header className={styles.lobbyMenu}>
      <div className={styles.gameName}>
        <GamePicture image={neonFistPicture} className={styles.neonFist} />
        <h1 className={styles.gameTitle}>Gambit</h1>
      </div>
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
      <p role="status" className={styles.connectionLost}>
        {isConnected ? "" : "Lost the connection. Reconnecting…"}
      </p>
    </header>
  );
}
