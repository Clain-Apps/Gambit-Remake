"use client";

import { useAssetPreloading } from "@/client/asset-preloading/use-asset-preloading";
import { useServerConnection } from "@/client/server-communications/use-server-connection";
import styles from "./gambit.module.scss";
import { InGame } from "./in-game/in-game";
import { LandingPage } from "./landing-page/landing-page";
import { MatchmakingLobby } from "./matchmaking-lobby/matchmaking-lobby";
import { SceneProgression } from "./scene-progression";

// The root of the interface. A connected client is always in one of three states: in a game, without
// a name yet, or in the matchmaking lobby.
export function Gambit() {
  const { isConnected, player, lobbyState, gameView, sendToServer, sendManagerCommand, closeGame } =
    useServerConnection();
  useAssetPreloading();

  if (player === undefined) {
    return (
      <p role="status" className={styles.connecting}>
        Connecting…
      </p>
    );
  }

  if (gameView !== null) {
    return (
      <SceneProgression place="office">
        <InGame
          gameView={gameView}
          isConnected={isConnected}
          onArrive={() => sendToServer("arriveInGame")}
          onSetReady={(isReady) => sendToServer("setReady", isReady, gameView.weekNumber)}
          onSendCommand={sendManagerCommand}
          onStopGame={() => sendToServer("stopGame")}
          onReturnToLobby={closeGame}
        />
      </SceneProgression>
    );
  }

  if (player === null) {
    return (
      <SceneProgression place="street">
        <LandingPage
          isConnected={isConnected}
          onEnterLobby={(playerName) => sendToServer("enterLobby", playerName)}
        />
      </SceneProgression>
    );
  }

  return (
    <SceneProgression place="lobby">
      <MatchmakingLobby
        player={player}
        lobbyState={lobbyState}
        isConnected={isConnected}
        sendToServer={sendToServer}
      />
    </SceneProgression>
  );
}
