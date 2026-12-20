import { useEffect, useRef, type FormEvent } from "react";
import type { ChatMessage } from "@/shared-types/matchmaking-lobby/lobby-state";
import { textLengthLimits } from "@/shared-types/matchmaking-lobby/text-length-limits";
import styles from "./matchmaking-lobby.module.scss";

export function GlobalChat({
  globalChat,
  onSendMessage,
}: {
  globalChat: ChatMessage[];
  onSendMessage(message: string): void;
}) {
  const messagesReference = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const messages = messagesReference.current;
    if (messages !== null) messages.scrollTop = messages.scrollHeight;
  }, [globalChat]);

  function sendMessage(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const form = event.currentTarget;
    const message = String(new FormData(form).get("message") ?? "").trim();
    if (message === "") return;
    onSendMessage(message);
    form.reset();
  }

  return (
    <af-panel className={styles.globalChat}>
      <af-heading level="2">Global chat</af-heading>
      <ol ref={messagesReference} className={styles.chatMessages} aria-live="polite">
        {globalChat.length === 0 && <li className={styles.emptyMessage}>No messages yet.</li>}
        {globalChat.map((chatMessage) => (
          <li key={chatMessage.id}>
            <strong>{chatMessage.playerName}:</strong> {chatMessage.message}
          </li>
        ))}
      </ol>
      <form className={styles.chatForm} onSubmit={sendMessage}>
        <input
          name="message"
          type="text"
          maxLength={textLengthLimits.chatMessage}
          placeholder="Say something"
          aria-label="Chat message"
          autoComplete="off"
        />
        <button type="submit">Send</button>
      </form>
    </af-panel>
  );
}
