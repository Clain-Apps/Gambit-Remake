import type {
  ConnectionStatus,
  ServerConnection,
} from "@/client/server-communications/use-server-connection";
import type { LobbyPlayer } from "@/shared-types/communications/lobby-state";
import { GamesBeingCreated } from "./games-being-created";
import { GlobalChat } from "./global-chat";
import { OnlinePlayers } from "./online-players";
import styles from "./pre-game-lobby.module.scss";

const connectionStatusLabels: Record<ConnectionStatus, string> = {
  connecting: "Connecting",
  connected: "Connected",
  disconnected: "Disconnected, reconnecting",
};

export function PreGameLobby({
  player,
  serverConnection,
}: {
  player: LobbyPlayer;
  serverConnection: ServerConnection;
}) {
  const {
    connectionStatus,
    lobbyState,
    createGame,
    joinGame,
    leaveGame,
    startGame,
    sendGlobalChatMessage,
  } = serverConnection;

  return (
    <section className={styles.preGameLobby}>
      <div className={styles.lobbyHeader}>
        <af-heading level="1">Pre-game lobby</af-heading>
        <p className={styles.connectionStatus} data-status={connectionStatus}>
          Playing as <strong>{player.name}</strong>. {connectionStatusLabels[connectionStatus]}
        </p>
      </div>

      {lobbyState === undefined ? (
        <p>Joining the lobby…</p>
      ) : (
        <div className={styles.lobbyColumns}>
          <GamesBeingCreated
            gamesBeingCreated={lobbyState.gamesBeingCreated}
            playerId={player.id}
            onCreateGame={createGame}
            onJoinGame={joinGame}
            onLeaveGame={leaveGame}
            onStartGame={startGame}
          />
          <OnlinePlayers onlinePlayers={lobbyState.onlinePlayers} playerId={player.id} />
          <GlobalChat globalChat={lobbyState.globalChat} onSendMessage={sendGlobalChatMessage} />
        </div>
      )}
    </section>
  );
}
