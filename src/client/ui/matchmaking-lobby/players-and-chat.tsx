import type { ChatMessage } from "@/shared-types/matchmaking-lobby/lobby-messages";
import type { Player } from "@/shared-types/player";
import { GlobalChat } from "./global-chat";
import styles from "./players-and-chat.module.scss";

// Always in view along the bottom of the lobby: who is online, and the chat they share.
export function PlayersAndChat({
  onlinePlayers,
  globalChat,
  isConnected,
  onSendMessage,
}: {
  onlinePlayers: Player[];
  globalChat: ChatMessage[];
  isConnected: boolean;
  // Without it, the chat can only be read.
  onSendMessage?(message: string): void;
}) {
  return (
    <div className={styles.playersAndChat}>
      <section className={styles.onlinePlayers} aria-labelledby="online-players-title">
        <h2 id="online-players-title">
          Online <span className={styles.onlineCount}>{onlinePlayers.length}</span>
        </h2>
        {/* Focusable, so the list can be scrolled with the keyboard. */}
        <ul className={styles.playerNames} aria-label="Online players" tabIndex={0}>
          {onlinePlayers.map((player) => (
            <li key={player.id}>{player.name}</li>
          ))}
        </ul>
      </section>
      <GlobalChat globalChat={globalChat} isConnected={isConnected} onSendMessage={onSendMessage} />
    </div>
  );
}
