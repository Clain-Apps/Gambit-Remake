import { useEffect, useRef } from "react";
import type { SendToServer } from "@/client/server-communications/use-server-connection";
import { GamePicture } from "@/client/ui/game-picture";
import type { LobbyState } from "@/shared-types/matchmaking-lobby/lobby-state";
import type { Player } from "@/shared-types/player";
import { CreateGameSign } from "./create-game-sign";
import { GamePanel } from "./game-panel";
import { GlobalChat } from "./global-chat";
import {
  neonFistPicture,
  phoneScenePicture,
  phoneScreen,
  wideScenePicture,
} from "./lobby-pictures";
import styles from "./matchmaking-lobby.module.scss";
import { OnlinePlayers } from "./online-players";

// Outside the club. The player creates a game or joins one, and nothing else asks for attention.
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

      <header className={styles.gameName}>
        <GamePicture image={neonFistPicture} className={styles.neonFist} />
        <h1 className={styles.gameTitle}>Gambit</h1>
      </header>

      <Games
        lobbyState={lobbyState}
        playerId={player.id}
        isConnected={isConnected}
        sendToServer={sendToServer}
      />

      {lobbyState !== undefined && (
        <aside className={styles.sidePanel} aria-label="Players and chat">
          <OnlinePlayers onlinePlayers={lobbyState.onlinePlayers} playerId={player.id} />
          <GlobalChat
            globalChat={lobbyState.globalChat}
            isConnected={isConnected}
            onSendMessage={(message) => sendToServer("sendGlobalChatMessage", message)}
          />
        </aside>
      )}

      <button
        type="button"
        data-emphasis="sign"
        className={styles.exitButton}
        aria-label="Exit to the street, where you can change your name"
        disabled={!isConnected}
        onClick={() => sendToServer("leaveLobby")}
      >
        <i aria-hidden="true" />
        Exit
      </button>
    </div>
  );
}

// The game the player is in, or the games they could join, or the sign to create the first one.
function Games({
  lobbyState,
  playerId,
  isConnected,
  sendToServer,
}: {
  lobbyState: LobbyState | undefined;
  playerId: string;
  isConnected: boolean;
  sendToServer: SendToServer;
}) {
  const sectionReference = useRef<HTMLElement>(null);
  const openGames = lobbyState?.gamesBeingCreated ?? [];
  const joinedGame = openGames.find((game) => game.players.some(({ id }) => id === playerId));
  const isInGame = joinedGame !== undefined;
  const wasInGame = useRef(isInGame);

  // The button that was pressed has gone, so focus moves to where its replacement is.
  useEffect(() => {
    if (wasInGame.current === isInGame) return;
    wasInGame.current = isInGame;
    sectionReference.current?.focus();
  }, [isInGame]);

  function createGame(): void {
    sendToServer("createGame");
  }

  return (
    <section ref={sectionReference} tabIndex={-1} className={styles.games} aria-label="Games">
      {!isConnected && (
        <p role="alert" className={styles.connectionLost}>
          Lost the connection. Reconnecting…
        </p>
      )}

      {lobbyState !== undefined && openGames.length === 0 && (
        <CreateGameSign isConnected={isConnected} onCreateGame={createGame} />
      )}

      {(joinedGame === undefined ? openGames : [joinedGame]).map((game) => (
        <GamePanel
          key={game.id}
          game={game}
          playerId={playerId}
          isConnected={isConnected}
          onJoinGame={() => sendToServer("joinGame", game.id)}
          onLeaveGame={() => sendToServer("leaveGame")}
          onStartGame={() => sendToServer("startGame")}
        />
      ))}

      {openGames.length > 0 && !isInGame && (
        <button type="button" data-emphasis="sign" disabled={!isConnected} onClick={createGame}>
          Create your own
        </button>
      )}
    </section>
  );
}
