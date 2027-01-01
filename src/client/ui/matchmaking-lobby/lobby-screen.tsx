import type { ReactNode } from "react";
import { BackButton } from "@/client/ui/back-button";
import { GambitLogo } from "@/client/ui/pre-game-look/gambit-logo";
import type { ChatMessage } from "@/shared-types/matchmaking-lobby/lobby-messages";
import type { LobbyState } from "@/shared-types/matchmaking-lobby/lobby-state";
import { AlleyScene } from "./alley-scene";
import styles from "./matchmaking-lobby.module.scss";
import { PlayersAndChat } from "./players-and-chat";

// What the lobby looks like to everybody in it, whether they play or are a screen for the whole room.
export function LobbyScreen({
  lobbyState,
  globalChat,
  isConnected,
  createGameButton,
  managerPicker,
  inviteButton,
  onLeave,
  onSendMessage,
  children,
}: {
  // Undefined until the server has answered.
  lobbyState: LobbyState | undefined;
  globalChat: ChatMessage[];
  isConnected: boolean;
  createGameButton?: ReactNode;
  // Only for players.
  managerPicker?: ReactNode;
  inviteButton?: ReactNode;
  // Only on a game display. A player has Back in the bar at the top.
  onLeave?(): void;
  // Without it, the chat can only be read.
  onSendMessage?(message: string): void;
  // The games.
  children: ReactNode;
}) {
  return (
    <div className={styles.matchmakingLobby}>
      <AlleyScene />

      <div className={`${styles.interface} ${createGameButton ? "" : styles.withoutCreateGame}`}>
        <header className={styles.header}>
          <GambitLogo />
          <div className={styles.navigation}>
            {onLeave && <BackButton disabled={!isConnected} onClick={onLeave} />}
            <p role="status" className={styles.connectionStatus}>
              {isConnected ? "" : "Reconnecting…"}
            </p>
          </div>
        </header>

        {createGameButton && <div className={styles.createGame}>{createGameButton}</div>}

        <section className={styles.games} aria-label="Games">
          {lobbyState === undefined && (
            <p role="status" className={styles.message}>
              Joining the lobby…
            </p>
          )}
          {children}
        </section>

        {managerPicker}
        {inviteButton}

        <PlayersAndChat
          onlinePlayers={lobbyState?.onlinePlayers ?? []}
          globalChat={globalChat}
          isConnected={isConnected}
          onSendMessage={onSendMessage}
        />
      </div>
    </div>
  );
}

export function LobbyMessage({ children }: { children: ReactNode }) {
  return (
    <p role="status" className={styles.message}>
      {children}
    </p>
  );
}
