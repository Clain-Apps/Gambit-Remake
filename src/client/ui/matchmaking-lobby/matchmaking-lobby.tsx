import type { SendToServer } from "@/client/server-communications/use-server-connection";
import { GamePicture } from "@/client/ui/game-picture";
import type { LobbyState } from "@/shared-types/matchmaking-lobby/lobby-state";
import type { Player } from "@/shared-types/player";
import { GamesBeingCreated } from "./games-being-created";
import { GlobalChat } from "./global-chat";
import {
  neonFistPicture,
  phoneScenePicture,
  phoneScreen,
  wideScenePicture,
} from "./lobby-pictures";
import styles from "./matchmaking-lobby.module.scss";
import { OnlinePlayers } from "./online-players";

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

      <div className={styles.lobbyColumn}>
        <header className={styles.lobbyHeader}>
          <GamePicture image={neonFistPicture} className={styles.neonFist} />
          <h1 className={styles.gameTitle}>Gambit</h1>
          <small className={styles.label}>Lobby</small>
        </header>

        <div className={styles.identity}>
          <p role="status" className={styles.identityStatus}>
            <b className={styles.connectionStatus} data-connected={isConnected}>
              ● {isConnected ? "Online" : "Reconnecting…"}
            </b>
            <strong className={styles.playerName}>{player.name}</strong>
          </p>
          <button
            type="button"
            className={styles.textButton}
            disabled={!isConnected}
            onClick={() => sendToServer("leaveLobby")}
          >
            Change name
          </button>
        </div>

        <section className={styles.lobbyPanel} aria-label="Matchmaking lobby">
          {lobbyState === undefined ? (
            <p role="status" className={styles.joiningMessage}>
              Joining the lobby…
            </p>
          ) : (
            <>
              <GamesBeingCreated
                gamesBeingCreated={lobbyState.gamesBeingCreated}
                playerId={player.id}
                isConnected={isConnected}
                onCreateGame={() => sendToServer("createGame")}
                onJoinGame={(gameId) => sendToServer("joinGame", gameId)}
                onLeaveGame={() => sendToServer("leaveGame")}
                onStartGame={() => sendToServer("startGame")}
              />
              <OnlinePlayers onlinePlayers={lobbyState.onlinePlayers} playerId={player.id} />
              <GlobalChat
                globalChat={lobbyState.globalChat}
                isConnected={isConnected}
                onSendMessage={(message) => sendToServer("sendGlobalChatMessage", message)}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
