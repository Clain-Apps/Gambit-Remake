import Image, { getImageProps } from "next/image";
import type { SendToServer } from "@/client/server-communications/use-server-connection";
import type { LobbyState } from "@/shared-types/matchmaking-lobby/lobby-state";
import type { Player } from "@/shared-types/player";
import alleyEntrance from "./alley-entrance.webp";
import bouncerAtTheDoor from "./bouncer-at-the-door.webp";
import { GamesBeingCreated } from "./games-being-created";
import { GlobalChat } from "./global-chat";
import styles from "./matchmaking-lobby.module.scss";
import neonFist from "./neon-fist.webp";
import { OnlinePlayers } from "./online-players";

// Wide screens see the whole alley, with the club entrance on the right. Phones see the bouncer up
// close, with the lobby below his face.
const phoneWidth = "(max-width: 760px)";
const sharedSceneProps = {
  alt: "",
  sizes: "100vw",
  loading: "eager",
  fetchPriority: "high",
} as const;
const {
  props: { srcSet: phoneSceneSourceSet },
} = getImageProps({ ...sharedSceneProps, src: bouncerAtTheDoor });
const { props: wideSceneProps } = getImageProps({ ...sharedSceneProps, src: alleyEntrance });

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
        <source media={phoneWidth} srcSet={phoneSceneSourceSet} />
        {/* Optimised by Next.js through getImageProps, which next/image cannot do for art direction. */}
        {/* The alt text is empty, and comes in through the props. */}
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <img {...wideSceneProps} className={styles.sceneArt} />
      </picture>

      <div className={styles.lobbyColumn}>
        <header className={styles.lobbyHeader}>
          <Image src={neonFist} alt="" width={54} height={54} className={styles.neonFist} />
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
