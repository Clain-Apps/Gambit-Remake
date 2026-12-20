import type { SendToServer } from "@/client/server-communications/use-server-connection";
import type { LobbyState } from "@/shared-types/matchmaking-lobby/lobby-state";
import type { Player } from "@/shared-types/player";
import { GamesBeingCreated } from "./games-being-created";
import { GlobalChat } from "./global-chat";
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
    <section>
      <div className={styles.lobbyHeader}>
        <div>
          <af-heading level="1">Matchmaking lobby</af-heading>
          <p className={styles.connectionStatus} data-connected={isConnected}>
            Playing as <strong>{player.name}</strong>.{" "}
            {isConnected ? "Connected" : "Disconnected, reconnecting"}
          </p>
        </div>
        <button type="button" onClick={() => sendToServer("leaveLobby")}>
          Change name
        </button>
      </div>

      {lobbyState === undefined ? (
        <p>Joining the lobby…</p>
      ) : (
        <div className={styles.lobbyColumns}>
          <GamesBeingCreated
            gamesBeingCreated={lobbyState.gamesBeingCreated}
            playerId={player.id}
            onCreateGame={() => sendToServer("createGame")}
            onJoinGame={(gameId) => sendToServer("joinGame", gameId)}
            onLeaveGame={() => sendToServer("leaveGame")}
            onStartGame={() => sendToServer("startGame")}
          />
          <OnlinePlayers onlinePlayers={lobbyState.onlinePlayers} playerId={player.id} />
          <GlobalChat
            globalChat={lobbyState.globalChat}
            onSendMessage={(message) => sendToServer("sendGlobalChatMessage", message)}
          />
        </div>
      )}
    </section>
  );
}
