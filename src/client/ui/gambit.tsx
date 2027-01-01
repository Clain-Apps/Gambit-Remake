"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useAssetPreloading } from "@/client/asset-preloading/use-asset-preloading";
import { useLookedAway } from "@/client/player-journey/use-looked-away";
import { readVisit } from "@/client/player-journey/visit";
import {
  readRememberedManager,
  rememberManager,
} from "@/client/server-communications/remembered-client";
import {
  becomeGameDisplay,
  readIsGameDisplay,
  subscribeToIsGameDisplay,
} from "@/client/server-communications/remembered-display";
import { useServerConnection } from "@/client/server-communications/use-server-connection";
import { usePressSounds } from "@/client/ui/interface-sounds/use-press-sounds";
import { useSoundAfterFirstTouch } from "@/client/ui/play-sound";
import { managerPortraits, type ManagerPortrait } from "@/shared-types/game/portrait";
import { hookNames } from "@/shared-types/player-journey/hooks";
import styles from "./gambit.module.scss";
import { GameDisplay } from "./game-display/game-display";
import { InGame } from "./in-game/in-game";
import { Introduction } from "./introduction/introduction";
import { LandingPage } from "./landing-page/landing-page";
import { MatchmakingLobby } from "./matchmaking-lobby/matchmaking-lobby";
import { ProfileOffers } from "./player-accounts/profile-offers";
import { SceneProgression } from "./scene-progression";
import { useInvitation, type Invitation } from "./use-invitation";

// The root of the interface. This tab is either somebody's own, or a screen that everybody watches.
export function Gambit({ invitation }: { invitation?: Invitation }) {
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
  return isGameDisplay ? <GameDisplay /> : <PlayerScreens invitation={invitation} />;
}

// A connected player is always in one of three states: in a game, without a name yet, or in the
// matchmaking lobby. Whoever does not know the game yet is shown it first, and anybody can practise.
function PlayerScreens({ invitation }: { invitation?: Invitation }) {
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
    experience,
    finishIntroduction,
    readInviteCode,
    acceptInvite,
    sendToServer,
    enterLobby,
    chooseManager,
    sendManagerCommand,
    closeGame,
  } = useServerConnection();

  const isNamed = player !== null && player !== undefined;
  const inviteOutcome = useInvitation(invitation, isNamed, acceptInvite);
  const [isPractising, setIsPractising] = useState(false);
  // Before they have a name: looking at the game, or done with that.
  const [firstLook, setFirstLook] = useState<"not-yet" | "playing" | "done">("not-yet");
  const [ownManager, setOwnManager] = useState(dealOwnManager);
  const noteLookingAway = useCallback(
    (seconds: number) => sendToServer("recordStep", "looked-away", `${seconds} s`),
    [sendToServer],
  );
  useLookedAway(noteLookingAway);

  const isPlayingGame = gameView !== null;
  const needsIntroduction =
    isNamed && experience !== undefined && !experience.isIntroduced && !isPlayingGame;
  const isLearning = needsIntroduction || (isNamed && isPractising && !isPlayingGame);
  // Whoever hosts their game can see that they are still at it.
  useEffect(() => {
    if (isNamed) sendToServer("setLearning", isLearning);
  }, [isNamed, isLearning, sendToServer]);

  useEffect(() => {
    if (needsIntroduction || firstLook === "playing") {
      sendToServer("recordStep", "introduction-started", null);
    }
  }, [needsIntroduction, firstLook, sendToServer]);

  if (player === undefined) return <Connecting />;

  function endIntroduction(hasSkipped: boolean): void {
    sendToServer("recordStep", hasSkipped ? "introduction-skipped" : "introduction-finished", null);
    finishIntroduction();
    setFirstLook("done");
  }

  function offerAccountChoices(place: "lobby" | "game") {
    return (
      <ProfileOffers
        place={place}
        profileStatus={profileStatus}
        linkNews={linkNews}
        accountRequests={accountRequests}
        sendToServer={sendToServer}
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
          onReturnToLobby={() => {
            // Nobody who has played a real game needs it explained any more.
            if (experience?.isIntroduced === false) finishIntroduction();
            closeGame();
          }}
        />
        {hasTimeToSpare && offerAccountChoices("game")}
      </SceneProgression>
    );
  }

  if (player === null && firstLook === "playing") {
    return (
      <SceneProgression place="arena">
        <Introduction
          manager={ownManager}
          onChangeManager={() => {
            const manager = dealAnotherManager(ownManager);
            rememberManager(manager);
            setOwnManager(manager);
          }}
          wayOnLabel="Play against people"
          onStep={(step, detail) => sendToServer("recordStep", step, detail ?? null)}
          onFinish={endIntroduction}
        />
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
          inviter={invitation?.inviter}
          hook={readVisit().hook ?? hookNames[0]}
          hasSeenTheGame={firstLook === "done"}
          onTryTheGame={() => {
            // The one they meet now is the one they keep.
            rememberManager(ownManager);
            setFirstLook("playing");
          }}
          onKnowsTheGame={finishIntroduction}
          accountRequests={profileStatus === "unavailable" ? undefined : accountRequests}
        />
      </SceneProgression>
    );
  }

  const joinedGame = lobbyState?.gamesBeingCreated.find((game) =>
    game.players.some(({ id }) => id === player.id),
  );

  if (isLearning) {
    return (
      <SceneProgression place="arena">
        <Introduction
          key={isPractising ? "practice" : "introduction"}
          isPractice={!needsIntroduction}
          manager={player.chosenManager}
          onChangeManager={() => chooseManager(null)}
          seatNote={joinedGame && `You have a seat in ${joinedGame.creator.name}’s game`}
          wayOnLabel={joinedGame ? "Take your seat" : "Go to the lobby"}
          onStep={(step, detail) => sendToServer("recordStep", step, detail ?? null)}
          onFinish={(hasSkipped) => {
            if (needsIntroduction) endIntroduction(hasSkipped);
            setIsPractising(false);
          }}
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
        readInviteCode={readInviteCode}
        onPractise={() => setIsPractising(true)}
        awaitedInviter={inviteOutcome === "waiting" ? invitation?.inviter.name : undefined}
      />
      {offerAccountChoices("lobby")}
    </SceneProgression>
  );
}

// Who somebody without a name is, until they have one and the server takes over.
function dealOwnManager(): ManagerPortrait {
  return readRememberedManager() ?? dealAnotherManager(null);
}

function dealAnotherManager(current: ManagerPortrait | null): ManagerPortrait {
  const others = managerPortraits.filter((manager) => manager !== current);
  return others[Math.floor(Math.random() * others.length)];
}

function Connecting() {
  return (
    <p role="status" className={styles.connecting}>
      Connecting…
    </p>
  );
}
