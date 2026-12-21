import type { Player } from "@/shared-types/player";
import styles from "./matchmaking-lobby.module.scss";
import { PlayerAvatar } from "./player-avatar";

export function OnlinePlayers({
  onlinePlayers,
  playerId,
}: {
  onlinePlayers: Player[];
  playerId: string;
}) {
  return (
    <section className={styles.onlinePlayers} aria-labelledby="online-players-title">
      <h2 id="online-players-title" className={styles.sideTitle}>
        Online <span className={styles.onlineCount}>{onlinePlayers.length}</span>
      </h2>
      {/* Focusable, so a long list can be scrolled with the keyboard. */}
      <ul className={styles.playerNames} tabIndex={0} aria-label="Online players">
        {onlinePlayers.map((player) => (
          <li key={player.id}>
            <PlayerAvatar playerName={player.name} />
            <span>
              {player.name}
              {player.id === playerId && " (you)"}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
