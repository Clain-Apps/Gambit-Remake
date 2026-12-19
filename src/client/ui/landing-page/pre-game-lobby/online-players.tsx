import type { LobbyPlayer } from "@/shared-types/communications/lobby-state";
import styles from "./pre-game-lobby.module.scss";

export function OnlinePlayers({
  onlinePlayers,
  playerId,
}: {
  onlinePlayers: LobbyPlayer[];
  playerId: string;
}) {
  return (
    <af-panel tone="muted">
      <af-heading level="2">Online players ({onlinePlayers.length})</af-heading>
      <ul className={styles.lobbyList}>
        {onlinePlayers.map((player) => (
          <li key={player.id}>
            {player.name}
            {player.id === playerId && " (you)"}
          </li>
        ))}
      </ul>
    </af-panel>
  );
}
