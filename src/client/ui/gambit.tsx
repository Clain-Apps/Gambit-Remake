"use client";

import { useSyncExternalStore } from "react";
import { useAssetPreloading } from "@/client/asset-preloading/use-asset-preloading";
import {
  becomeGameDisplay,
  readIsGameDisplay,
  subscribeToIsGameDisplay,
} from "@/client/server-communications/remembered-display";
import { useServerConnection } from "@/client/server-communications/use-server-connection";
import { usePressSounds } from "@/client/ui/interface-sounds/use-press-sounds";
import { useSoundAfterFirstTouch } from "@/client/ui/play-sound";
import styles from "./gambit.module.scss";
import { GameDisplay } from "./game-display/game-display";
import { InGame } from "./in-game/in-game";
import { LandingPage } from "./landing-page/landing-page";
import { MatchmakingLobby } from "./matchmaking-lobby/matchmaking-lobby";
import { ProfileOffers } from "./player-accounts/profile-offers";
import { SceneProgression } from "./scene-progression";

// The root of the interface. This tab is either somebody's own, or a screen that everybody watches.
export function Gambit() {
  useAssetPreloading();
  useSoundAfterFirstTouch();
  usePressSounds();
  // Undefined on the server, which cannot know.
  const isGameDisplay = useSyncExternalStore(
    subscribeToIsGameDisplay,
    readIsGameDisplay,
    () => undefined,
  );

  if (isGameDisplay === undefined) return <Connecting />;
  return isGameDisplay ? <GameDisplay /> : <PlayerScreens />;
}

// A connected player is always in one of three states: in a game, without a name yet, or in the
// matchmaking lobby.
function PlayerScreens() {
  const {
    isConnected,
    player,
    lobbyState,
    globalChat,
    gamesBeingPlayed,
    gameView,
    profileStatus,
    accountRequests,
    deviceProfiles,
    linkNews,
    sendToServer,
    enterLobby,
    chooseManager,
    sendManagerCommand,
    closeGame,
  } = useServerConnection();

  if (player === undefined) return <Connecting />;

  function offerAccountChoices(place: "lobby" | "game") {
    return (
      <ProfileOffers
        place={place}
        profileStatus={profileStatus}
        linkNews={linkNews}
        accountRequests={accountRequests}
      />
    );
  }

  if (gameView !== null) {
    // The stages where a player can be left waiting, and the screen has room.
    const hasTimeToSpare =
      gameView.results !== null ||
      gameView.weekStage === "manager-options" ||
      gameView.weekStage === "fight-day";
    return (
      <SceneProgression place="office">
        <InGame
          gameView={gameView}
          isConnected={isConnected}
          onArrive={() => sendToServer("arriveInGame")}
          onSetReady={(isReady) => sendToServer("setReady", isReady, gameView.weekNumber)}
          onSendCommand={sendManagerCommand}
          onVoteToDropPlayer={(playerId, isInFavour) =>
            sendToServer("voteToDropPlayer", playerId, isInFavour)
          }
          onReturnToLobby={closeGame}
        />
        {hasTimeToSpare && offerAccountChoices("game")}
      </SceneProgression>
    );
  }

  if (player === null) {
    return (
      <SceneProgression place="street">
        <LandingPage
          isConnected={isConnected}
          onEnterLobby={enterLobby}
          onBecomeGameDisplay={becomeGameDisplay}
          deviceProfiles={deviceProfiles}
          accountRequests={profileStatus === "unavailable" ? undefined : accountRequests}
        />
      </SceneProgression>
    );
  }

  return (
    <SceneProgression place="lobby">
      <MatchmakingLobby
        player={player}
        lobbyState={lobbyState}
        globalChat={globalChat}
        gamesBeingPlayed={gamesBeingPlayed}
        isConnected={isConnected}
        sendToServer={sendToServer}
        onChooseManager={chooseManager}
      />
      {offerAccountChoices("lobby")}
    </SceneProgression>
  );
}

function Connecting() {
  return (
    <p role="status" className={styles.connecting}>
      Connecting…
    </p>
  );
}
