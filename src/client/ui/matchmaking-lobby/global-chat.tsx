import { useCallback, useLayoutEffect, useRef, type FormEvent } from "react";
import type { ChatMessage } from "@/shared-types/matchmaking-lobby/lobby-messages";
import { textLengthLimits } from "@/shared-types/matchmaking-lobby/text-length-limits";
import styles from "./players-and-chat.module.scss";

export function GlobalChat({
  globalChat,
  isConnected,
  onSendMessage,
}: {
  globalChat: ChatMessage[];
  isConnected: boolean;
  // Without it, the chat can only be read.
  onSendMessage?(message: string): void;
}) {
  const { messagesReference, followNewMessages, noticeScrolling } = useNewestMessages(globalChat);

  // The message box stays usable while reconnecting, so nothing typed is lost. Only sending waits.
  function sendMessage(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!isConnected || onSendMessage === undefined) return;
    const form = event.currentTarget;
    const message = String(new FormData(form).get("message") ?? "").trim();
    if (message === "") return;
    followNewMessages();
    onSendMessage(message);
    form.reset();
  }

  return (
    <section className={styles.globalChat} aria-labelledby="global-chat-title">
      <h2 id="global-chat-title">Global chat</h2>
      {/* Focusable, so the history can be scrolled with the keyboard. */}
      <ol
        ref={messagesReference}
        className={styles.chatMessages}
        aria-live="polite"
        aria-label="Chat messages"
        tabIndex={0}
        onScroll={noticeScrolling}
      >
        {globalChat.map((chatMessage) => (
          <li key={chatMessage.id}>
            <span className={styles.senderName}>{chatMessage.playerName}:</span>{" "}
            {chatMessage.message}
          </li>
        ))}
      </ol>
      {onSendMessage && (
        <form className={styles.messageForm} onSubmit={sendMessage}>
          <input
            name="message"
            type="text"
            maxLength={textLengthLimits.chatMessage}
            placeholder="Message…"
            aria-label="Chat message"
            autoComplete="off"
            enterKeyHint="send"
          />
          <button type="submit" aria-label="Send message" disabled={!isConnected}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M22 2 2 9.5l7.5 3.5M22 2l-7.5 20-5-9M22 2 9.5 13"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </form>
      )}
    </section>
  );
}

// Keeps the newest message in view, unless the player has scrolled up to read earlier ones.
function useNewestMessages(globalChat: ChatMessage[]) {
  const messagesReference = useRef<HTMLOListElement>(null);
  const isFollowing = useRef(true);
  const lastSize = useRef("");

  const scrollToNewest = useCallback((): void => {
    const messages = messagesReference.current!;
    if (isFollowing.current) messages.scrollTop = messages.scrollHeight;
    lastSize.current = readSize(messages);
  }, []);

  useLayoutEffect(scrollToNewest, [globalChat, scrollToNewest]);

  // The list changes height when a phone's keyboard opens or the phone is turned.
  useLayoutEffect(() => {
    const resizeObserver = new ResizeObserver(scrollToNewest);
    resizeObserver.observe(messagesReference.current!);
    return () => resizeObserver.disconnect();
  }, [scrollToNewest]);

  function noticeScrolling(): void {
    const messages = messagesReference.current!;
    // The list moved because its size changed, not because the player scrolled.
    if (readSize(messages) !== lastSize.current) return scrollToNewest();
    const { scrollHeight, scrollTop, clientHeight } = messages;
    const nearlyAtTheEnd = 24;
    isFollowing.current = scrollHeight - scrollTop - clientHeight < nearlyAtTheEnd;
  }

  function followNewMessages(): void {
    isFollowing.current = true;
  }

  return { messagesReference, followNewMessages, noticeScrolling };
}

function readSize({ scrollHeight, clientHeight }: HTMLOListElement): string {
  return `${scrollHeight} ${clientHeight}`;
}
