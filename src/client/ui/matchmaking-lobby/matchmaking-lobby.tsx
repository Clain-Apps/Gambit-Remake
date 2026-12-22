import { useEffect, useRef } from "react";
import type { SendToServer } from "@/client/server-communications/use-server-connection";
import { GamePicture } from "@/client/ui/game-picture";
import type { LobbyState } from "@/shared-types/matchmaking-lobby/lobby-state";
import type { Player } from "@/shared-types/player";
import { AlleyScene } from "./alley-scene";
import { GamePanel } from "./game-panel";
import buttonStyles from "./lobby-buttons.module.scss";
import { gambitLogoPicture } from "./lobby-pictures";
import styles from "./matchmaking-lobby.module.scss";
import { PlayersAndChat } from "./players-and-chat";
import { useLobbyMusic } from "./use-lobby-music";
import { useVisibleScreenArea } from "./use-visible-screen-area";

export function MatchmakingLobby({
  player,
  lobbyState,
  isConnected,
  sendToServer,
}: {
  player: Player;
  lobbyState: LobbyState | undefined;
  isConnected: boolean;
  sendToServer: SendToServer;
}) {
  const visibleScreenArea = useVisibleScreenArea();
  useLobbyMusic();

  const gamesBeingCreated = lobbyState?.gamesBeingCreated ?? [];
  const joinedGame = gamesBeingCreated.find((game) =>
    game.players.some(({ id }) => id === player.id),
  );
  const isInGame = joinedGame !== undefined;
  const canCreateGame = lobbyState !== undefined && !isInGame;
  const { createGameButtonReference, joinedGameHeadingReference } = useFocusAfterJoining(isInGame);

  return (
    <div className={styles.matchmakingLobby} style={visibleScreenArea}>
      <AlleyScene />

      <div className={`${styles.interface} ${canCreateGame ? "" : styles.withoutCreateGame}`}>
        <header className={styles.header}>
          <h1>
            <GamePicture
              image={gambitLogoPicture}
              alt="Gambit"
              className={styles.logo}
              fallback="Gambit"
            />
          </h1>
          <div className={styles.navigation}>
            <button
              type="button"
              className={styles.backButton}
              disabled={!isConnected}
              onClick={() => sendToServer("leaveLobby")}
            >
              <svg viewBox="0 0 9 16" aria-hidden="true">
                <path d="M8 1 1 8l7 7" {...iconStroke} />
              </svg>
              Back
            </button>
            <p role="status" className={styles.connectionStatus}>
              {isConnected ? "" : "Reconnecting…"}
            </p>
          </div>
        </header>

        {canCreateGame && (
          <button
            ref={createGameButtonReference}
            type="button"
            className={`${buttonStyles.neonButton} ${styles.createGameButton}`}
            disabled={!isConnected}
            onClick={() => sendToServer("createGame")}
          >
            Create Game
            <svg viewBox="0 0 9 16" aria-hidden="true">
              <path d="m1 1 7 7-7 7" {...iconStroke} />
            </svg>
          </button>
        )}

        <section className={styles.games} aria-label="Games">
          {lobbyState === undefined && (
            <p role="status" className={styles.joiningMessage}>
              Joining the lobby…
            </p>
          )}
          {(joinedGame === undefined ? gamesBeingCreated : [joinedGame]).map((game) => (
            <GamePanel
              key={game.id}
              game={game}
              playerId={player.id}
              isConnected={isConnected}
              headingReference={game === joinedGame ? joinedGameHeadingReference : undefined}
              onJoinGame={() => sendToServer("joinGame", game.id)}
              onLeaveGame={() => sendToServer("leaveGame")}
              onStartGame={() => sendToServer("startGame")}
            />
          ))}
        </section>

        <PlayersAndChat
          onlinePlayers={lobbyState?.onlinePlayers ?? []}
          globalChat={lobbyState?.globalChat ?? []}
          isConnected={isConnected}
          onSendMessage={(message) => sendToServer("sendGlobalChatMessage", message)}
        />
      </div>
    </div>
  );
}

const iconStroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

// The button that was pressed has gone, so focus moves to what replaced it.
function useFocusAfterJoining(isInGame: boolean) {
  const createGameButtonReference = useRef<HTMLButtonElement>(null);
  const joinedGameHeadingReference = useRef<HTMLHeadingElement>(null);
  const wasInGame = useRef(isInGame);

  useEffect(() => {
    if (wasInGame.current === isInGame) return;
    wasInGame.current = isInGame;
    // Somebody typing a message keeps their place, such as when the host cancels the game.
    if (document.activeElement instanceof HTMLInputElement) return;
    (isInGame ? joinedGameHeadingReference : createGameButtonReference).current?.focus();
  }, [isInGame]);

  return { createGameButtonReference, joinedGameHeadingReference };
}
