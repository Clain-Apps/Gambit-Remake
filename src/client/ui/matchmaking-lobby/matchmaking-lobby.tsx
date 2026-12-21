import type { SendToServer } from "@/client/server-communications/use-server-connection";
import { GamePicture } from "@/client/ui/game-picture";
import type { LobbyState } from "@/shared-types/matchmaking-lobby/lobby-state";
import type { Player } from "@/shared-types/player";
import { GamesBeingCreated } from "./games-being-created";
import { GlobalChat } from "./global-chat";
import { LobbyMenu } from "./lobby-menu";
import { phoneScenePicture, phoneScreen, wideScenePicture } from "./lobby-pictures";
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
  const gamesBeingCreated = lobbyState?.gamesBeingCreated ?? [];
  const joinedGame = gamesBeingCreated.find((game) =>
    game.players.some(({ id }) => id === player.id),
  );

  function createGame(): void {
    sendToServer("createGame");
  }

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

      <LobbyMenu
        isConnected={isConnected}
        showCreateGame={gamesBeingCreated.length > 0 && joinedGame === undefined}
        onCreateGame={createGame}
      />

      {lobbyState === undefined ? (
        <p role="status" className={styles.joiningMessage}>
          Joining the lobby…
        </p>
      ) : (
        <>
          <section className={styles.stage} aria-label="Games">
            <GamesBeingCreated
              gamesBeingCreated={gamesBeingCreated}
              joinedGame={joinedGame}
              playerId={player.id}
              isConnected={isConnected}
              onCreateGame={createGame}
              onJoinGame={(gameId) => sendToServer("joinGame", gameId)}
              onLeaveGame={() => sendToServer("leaveGame")}
              onStartGame={() => sendToServer("startGame")}
            />
          </section>
          <aside className={styles.sidePanel} aria-label="Players and chat">
            <OnlinePlayers onlinePlayers={lobbyState.onlinePlayers} playerId={player.id} />
            <GlobalChat
              globalChat={lobbyState.globalChat}
              isConnected={isConnected}
              onSendMessage={(message) => sendToServer("sendGlobalChatMessage", message)}
            />
          </aside>
        </>
      )}

      <button
        type="button"
        className={styles.exitButton}
        aria-label="Exit to the front door, where you can change your name"
        disabled={!isConnected}
        onClick={() => sendToServer("leaveLobby")}
      >
        ← Exit
      </button>
    </div>
  );
}
