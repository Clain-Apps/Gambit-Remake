import type { Player } from "@/shared-types/player";
import styles from "./matchmaking-lobby.module.scss";

export function OnlinePlayers({
  onlinePlayers,
  playerId,
}: {
  onlinePlayers: Player[];
  playerId: string;
}) {
  return (
    <details open className={styles.onlinePlayers}>
      <summary>
        <h2>Online players ({onlinePlayers.length})</h2>
      </summary>
      <ul className={styles.playerNames}>
        {onlinePlayers.map((player) => (
          <li key={player.id}>
            {player.name}
            {player.id === playerId && " (you)"}
          </li>
        ))}
      </ul>
    </details>
  );
}
