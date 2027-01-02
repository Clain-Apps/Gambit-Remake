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
import { GuideGameMode } from "./game-guide/guide-game-mode";
import { GameDisplay } from "./game-display/game-display";
import { InGame } from "./in-game/in-game";
import { LeaveGameDialog } from "./in-game/leave-game-dialog";
import { Introduction } from "./introduction/introduction";
import { LandingPage } from "./landing-page/landing-page";
import { MatchmakingLobby } from "./matchmaking-lobby/matchmaking-lobby";
import { ProfileButton } from "./player-accounts/profile-button";
import { PlayerSettings } from "./player-accounts/player-settings";
import { PlayingElsewhere } from "./playing-elsewhere/playing-elsewhere";
import { readPreferredGameMode, subscribeToPreferredGameMode } from "./preferred-game-mode";
import { SceneProgression } from "./scene-progression";
import { ScreenWithTopBar } from "./top-bar/screen-with-top-bar";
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
    isPlayingElsewhere,
    player,
    lobbyState,
    globalChat,
    gamesBeingPlayed,
    gameView,
    profileStatus,
    isAdmin,
    accountRequests,
    deviceProfiles,
    linkNews,
    experience,
    isOpenToNewPlayers,
    finishIntroduction,
    readInviteCode,
    acceptInvite,
    sendToServer,
    enterLobby,
    chooseManager,
    sendManagerCommand,
    closeGame,
    leaveRunningGame,
  } = useServerConnection();

  const isNamed = player !== null && player !== undefined;
  const currentProfile = deviceProfiles.find((profile) => profile.isCurrent);
  const inviteOutcome = useInvitation(invitation, isNamed, acceptInvite);
  const [isPractising, setIsPractising] = useState(false);
  // Before they have a name: looking at the game, or done with that.
  const [firstLook, setFirstLook] = useState<"not-yet" | "playing" | "done">("not-yet");
  const [ownManager, setOwnManager] = useState(dealOwnManager);
  // Picked in their settings outside the lobby, and told to the server once they are in.
  const [managerPickedOutside, setManagerPickedOutside] = useState<ManagerPortrait | null>();
  const preferredGameMode = useSyncExternalStore(
    subscribeToPreferredGameMode,
    readPreferredGameMode,
    () => "advanced" as const,
  );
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

  const [isAskingToLeave, setIsAskingToLeave] = useState(false);
  const joinedGame = lobbyState?.gamesBeingCreated.find((game) =>
    game.players.some(({ id }) => id === player?.id),
  );

  function endIntroduction(hasSkipped: boolean): void {
    sendToServer("recordStep", hasSkipped ? "introduction-skipped" : "introduction-finished", null);
    finishIntroduction();
    setFirstLook("done");
  }

  if (isPlayingElsewhere) {
    return (
      <ScreenWithTopBar profileButton={null}>
        <PlayingElsewhere />
      </ScreenWithTopBar>
    );
  }

  function returnToLobby(): void {
    // Nobody who has played a real game needs it explained any more.
    if (experience?.isIntroduced === false) finishIntroduction();
    closeGame();
  }

  // One step out of the screen they are on, or nothing where there is no way further out.
  function findWayBack(): (() => void) | undefined {
    if (gameView !== null) {
      return gameView.results === null ? () => setIsAskingToLeave(true) : returnToLobby;
    }
    if (!isNamed) return firstLook === "not-yet" ? undefined : () => setFirstLook("not-yet");
    if (isLearning && !needsIntroduction) return () => setIsPractising(false);
    return () => {
      setFirstLook("not-yet");
      sendToServer("leaveLobby");
    };
  }

  // Not while a fight or a film is on.
  const hasTimeToSpare =
    gameView === null || gameView.results !== null || gameView.weekStage === "manager-options";

  return (
    <GuideGameMode value={gameView?.gameMode ?? joinedGame?.gameMode ?? preferredGameMode}>
      <ScreenWithTopBar
        onBack={findWayBack()}
        // Empty until the server has said who this is.
        profileButton={
          player !== undefined && (
            <ProfileButton
              key={JSON.stringify([
                player?.name ?? currentProfile?.name,
                profileStatus === "unavailable",
              ])}
              playerName={player?.name ?? currentProfile?.name}
              hasTimeToSpare={hasTimeToSpare}
              canSwitchPlayer={gameView === null && joinedGame === undefined}
              profileStatus={profileStatus}
              isAdmin={isAdmin}
              linkNews={linkNews}
              accountRequests={accountRequests}
              sendToServer={sendToServer}
              settings={renderSettings()}
            />
          )
        }
      >
        {renderScreen()}
        {isAskingToLeave && gameView !== null && gameView.results === null && (
          <LeaveGameDialog
            onStay={() => setIsAskingToLeave(false)}
            onLeave={() => {
              setIsAskingToLeave(false);
              leaveRunningGame();
            }}
          />
        )}
      </ScreenWithTopBar>
    </GuideGameMode>
  );

  function renderSettings() {
    const inLobby = lobbyState?.onlinePlayers.find(({ id }) => id === player?.id);
    return (
      <PlayerSettings
        chosenManager={inLobby?.chosenManager ?? managerPickedOutside ?? readRememberedManager()}
        takenManagers={
          joinedGame?.players
            .filter(({ id }) => id !== player?.id)
            .flatMap(({ chosenManager }) => chosenManager ?? []) ?? []
        }
        canChooseManager={isConnected && gameView === null}
        onChooseManager={(manager) => {
          chooseManager(manager);
          if (!isNamed) {
            setManagerPickedOutside(manager);
            if (manager !== null) setOwnManager(manager);
          }
        }}
        onChooseGameMode={(gameMode) => sendToServer("chooseGameMode", gameMode)}
      />
    );
  }

  function renderScreen() {
    if (player === undefined) return <Connecting />;

    if (gameView !== null) {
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
            onReturnToLobby={returnToLobby}
          />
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
            onEnterLobby={async (name, other) => {
              if (currentProfile?.name === name && experience?.isIntroduced === false)
                finishIntroduction();
              const outcome = await enterLobby(name, other);
              // Not for somebody else who plays on this device.
              const isSamePlayer = currentProfile === undefined || currentProfile.name === name;
              if (outcome === "entered" && isSamePlayer && managerPickedOutside !== undefined) {
                chooseManager(managerPickedOutside);
                setManagerPickedOutside(undefined);
              }
              return outcome;
            }}
            onBecomeGameDisplay={becomeGameDisplay}
            deviceProfiles={deviceProfiles}
            isOpenToNewPlayers={isOpenToNewPlayers}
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
      </SceneProgression>
    );
  }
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
