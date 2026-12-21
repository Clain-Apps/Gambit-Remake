import { useEffect, useRef, useState } from "react";
import type { LobbyState } from "@/shared-types/matchmaking-lobby/lobby-state";
import { GlobalChat } from "./global-chat";
import styles from "./matchmaking-lobby.module.scss";
import { OnlinePlayers } from "./online-players";
import { PlayerAvatar } from "./player-avatar";

const facesInTheSummary = 4;
const messagesInTheSummary = 2;

// Who is online, and the global chat. Wide screens always show both. A phone has no room for that
// beside the games, so it shows a summary, which opens them over the lobby.
export function PlayersAndChat({
  lobbyState,
  playerId,
  isConnected,
  onSendMessage,
}: {
  lobbyState: LobbyState;
  playerId: string;
  isConnected: boolean;
  onSendMessage(message: string): void;
}) {
  const { onlinePlayers, globalChat } = lobbyState;
  const [isOpen, setIsOpen] = useState(false);
  const summaryReference = useRef<HTMLButtonElement>(null);
  const closeReference = useRef<HTMLButtonElement>(null);
  const latestMessages = globalChat.slice(-messagesInTheSummary);

  useEffect(() => {
    if (isOpen) closeReference.current?.focus();
  }, [isOpen]);

  function close(): void {
    setIsOpen(false);
    // The summary cannot take focus until it is showing again.
    requestAnimationFrame(() => summaryReference.current?.focus());
  }

  return (
    <div className={styles.playersAndChat} data-open={isOpen}>
      <button
        ref={summaryReference}
        type="button"
        className={styles.summary}
        aria-label={`Open players and chat. ${onlinePlayers.length} online.`}
        onClick={() => setIsOpen(true)}
      >
        <span className={styles.summaryPlayers}>
          <span className={styles.faces}>
            {onlinePlayers.slice(0, facesInTheSummary).map(({ id, name }) => (
              <PlayerAvatar key={id} playerName={name} />
            ))}
          </span>
          {onlinePlayers.length} online
          <i className={styles.openArrow} aria-hidden="true" />
        </span>
        {latestMessages.length === 0 ? (
          <span className={styles.summaryMessage}>Say hello in the global chat</span>
        ) : (
          latestMessages.map(({ id, playerName, message }) => (
            <span key={id} className={styles.summaryMessage}>
              <b>{playerName}</b> {message}
            </span>
          ))
        )}
      </button>

      <div className={styles.backdrop} onClick={close} aria-hidden="true" />
      <aside
        className={styles.panel}
        aria-label="Players and chat"
        onKeyDown={(event) => {
          if (event.key === "Escape" && isOpen) close();
        }}
      >
        <button
          ref={closeReference}
          type="button"
          className={styles.closeButton}
          aria-label="Close players and chat"
          onClick={close}
        >
          Close
        </button>
        <OnlinePlayers onlinePlayers={onlinePlayers} playerId={playerId} />
        <GlobalChat
          globalChat={globalChat}
          isOpen={isOpen}
          isConnected={isConnected}
          onSendMessage={onSendMessage}
        />
      </aside>
    </div>
  );
}
