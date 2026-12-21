import { useEffect, useRef, type FormEvent } from "react";
import type { ChatMessage } from "@/shared-types/matchmaking-lobby/lobby-state";
import { textLengthLimits } from "@/shared-types/matchmaking-lobby/text-length-limits";
import styles from "./matchmaking-lobby.module.scss";
import { neonColourOf, PlayerAvatar } from "./player-avatar";

export function GlobalChat({
  globalChat,
  isOpen,
  isConnected,
  onSendMessage,
}: {
  globalChat: ChatMessage[];
  // On a phone: whether the chat is showing. It cannot be scrolled until it is.
  isOpen: boolean;
  isConnected: boolean;
  onSendMessage(message: string): void;
}) {
  const messagesReference = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const messages = messagesReference.current;
    if (messages !== null) messages.scrollTop = messages.scrollHeight;
  }, [globalChat, isOpen]);

  // The message box stays usable while reconnecting, so nothing typed is lost. Only sending waits.
  function sendMessage(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!isConnected) return;
    const form = event.currentTarget;
    const message = String(new FormData(form).get("message") ?? "").trim();
    if (message === "") return;
    onSendMessage(message);
    form.reset();
  }

  return (
    <section className={styles.globalChat} aria-labelledby="global-chat-title">
      <h2 id="global-chat-title" className={styles.sideTitle}>
        Global chat
      </h2>
      {/* Focusable, so the history can be scrolled with the keyboard. */}
      <ol
        ref={messagesReference}
        className={styles.chatMessages}
        aria-live="polite"
        aria-label="Chat messages"
        tabIndex={0}
      >
        {globalChat.length === 0 && <li className={styles.emptyMessage}>No messages yet.</li>}
        {globalChat.map((chatMessage, index) => {
          // Several messages in a row from one player share a single name and avatar.
          const isFollowUp = globalChat[index - 1]?.playerName === chatMessage.playerName;
          return (
            <li key={chatMessage.id} data-follow-up={isFollowUp}>
              {!isFollowUp && <PlayerAvatar playerName={chatMessage.playerName} />}
              <div className={styles.chatMessage}>
                <b
                  className={isFollowUp ? "visually-hidden" : styles.chatName}
                  data-neon={neonColourOf(chatMessage.playerName)}
                >
                  {chatMessage.playerName}{" "}
                </b>
                {chatMessage.message}
              </div>
            </li>
          );
        })}
      </ol>
      <form className={styles.chatForm} onSubmit={sendMessage}>
        <input
          name="message"
          type="text"
          maxLength={textLengthLimits.chatMessage}
          placeholder="Message everyone…"
          aria-label="Chat message"
          autoComplete="off"
        />
        <button type="submit" disabled={!isConnected}>
          Send
        </button>
      </form>
    </section>
  );
}
