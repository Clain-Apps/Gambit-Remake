import styles from "./create-game-sign.module.scss";

// The neon sign that a player sees when nobody has a game open. Its arrows point at the club door.
export function CreateGameSign({
  isConnected,
  onCreateGame,
}: {
  isConnected: boolean;
  onCreateGame(): void;
}) {
  return (
    <button type="button" className={styles.sign} disabled={!isConnected} onClick={onCreateGame}>
      <span className={styles.words}>
        <span className={styles.create}>Create</span> <span className={styles.game}>game</span>
      </span>
      <span className={styles.arrows} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}
