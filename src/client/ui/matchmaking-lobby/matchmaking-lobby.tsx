import { useEffect, useRef } from "react";
import type { SendToServer } from "@/client/server-communications/use-server-connection";
import { GambitLogo } from "@/client/ui/gambit-logo/gambit-logo";
import { GamePicture } from "@/client/ui/game-picture";
import type { LobbyState } from "@/shared-types/matchmaking-lobby/lobby-state";
import type { Player } from "@/shared-types/player";
import { GamePanel } from "./game-panel";
import { phoneScenePicture, phoneScreen, wideScenePicture } from "./lobby-pictures";
import styles from "./matchmaking-lobby.module.scss";
import { PlayersAndChat } from "./players-and-chat";

// Outside the club. The alley is the screen, and everything to press is within reach of a thumb at
// the bottom of it. One button at a time is the main thing to do: create a game, join one, or start.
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
  const gamesReference = useRef<HTMLElement>(null);
  const openGames = lobbyState?.gamesBeingCreated ?? [];
  const joinedGame = openGames.find((game) => game.players.some(({ id }) => id === player.id));
  const shownGames = joinedGame === undefined ? openGames : [joinedGame];
  const isInGame = joinedGame !== undefined;
  const wasInGame = useRef(isInGame);

  // The button that was pressed has gone, so focus moves to where its replacement is.
  useEffect(() => {
    if (wasInGame.current === isInGame) return;
    wasInGame.current = isInGame;
    gamesReference.current?.focus();
  }, [isInGame]);

  return (
    <div className={styles.matchmakingLobby}>
      <picture className={styles.scene}>
        <source
          media={phoneScreen}
          srcSet={phoneScenePicture.attributes.srcSet}
          sizes={phoneScenePicture.attributes.sizes}
        />
        <GamePicture image={wideScenePicture} className={styles.sceneArt} />
      </picture>

      <header className={styles.logo}>
        <GambitLogo />
      </header>

      <section ref={gamesReference} tabIndex={-1} className={styles.games} aria-label="Games">
        {!isConnected && (
          <p role="alert" className={styles.connectionLost}>
            Lost the connection. Reconnecting…
          </p>
        )}
        {shownGames.map((game) => (
          <GamePanel
            key={game.id}
            game={game}
            playerId={player.id}
            isOneOfSeveral={shownGames.length > 1}
            isConnected={isConnected}
            onJoinGame={() => sendToServer("joinGame", game.id)}
            onLeaveGame={() => sendToServer("leaveGame")}
            onStartGame={() => sendToServer("startGame")}
          />
        ))}
      </section>

      {lobbyState !== undefined && (
        <PlayersAndChat
          lobbyState={lobbyState}
          playerId={player.id}
          isConnected={isConnected}
          onSendMessage={(message) => sendToServer("sendGlobalChatMessage", message)}
        />
      )}

      <div className={styles.lobbyButtons}>
        <button
          type="button"
          data-emphasis="secondary"
          className={styles.exitButton}
          aria-label="Exit to the street, where you can change your name"
          disabled={!isConnected}
          onClick={() => sendToServer("leaveLobby")}
        >
          Exit
        </button>
        {lobbyState !== undefined && !isInGame && (
          <button
            type="button"
            data-emphasis={openGames.length === 0 ? "main" : "secondary"}
            className={styles.createButton}
            disabled={!isConnected}
            onClick={() => sendToServer("createGame")}
          >
            Create game
          </button>
        )}
      </div>
    </div>
  );
}
