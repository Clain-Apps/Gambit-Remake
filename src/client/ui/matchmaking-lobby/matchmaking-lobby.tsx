import { useEffect, useRef } from "react";
import type { SendToServer } from "@/client/server-communications/use-server-connection";
import type { GameBeingPlayed } from "@/shared-types/game/game-messages";
import type { ManagerPortrait } from "@/shared-types/game/portrait";
import type { ChatMessage } from "@/shared-types/matchmaking-lobby/lobby-messages";
import type { GameBeingCreated, LobbyState } from "@/shared-types/matchmaking-lobby/lobby-state";
import type { Player } from "@/shared-types/player";
import { GuideGameMode } from "@/client/ui/game-guide/guide-game-mode";
import { FighterModelsPicker } from "./fighter-models-picker";
import { GameModePicker } from "./game-mode-picker";
import { GamePanel } from "./game-panel";
import { createGameSignPicture } from "./lobby-pictures";
import { HowTheGameWorksButton } from "./how-the-game-works-button";
import { InviteFriends } from "@/client/ui/invitations/invite-friends";
import { LobbyMessage, LobbyScreen } from "./lobby-screen";
import { ManagerPicker } from "./manager-picker";
import { NeonButton } from "./neon-button";
import { NeonSignButton } from "./neon-sign-button";
import { OutlineButton } from "./outline-button";

// The lobby for a player, who can create, join, leave and start games.
export function MatchmakingLobby({
  player,
  lobbyState,
  globalChat,
  gamesBeingPlayed,
  isConnected,
  sendToServer,
  onChooseManager,
  readInviteCode,
  onPractise,
  awaitedInviter,
}: {
  player: Player;
  lobbyState: LobbyState | undefined;
  globalChat: ChatMessage[];
  gamesBeingPlayed: GameBeingPlayed[];
  isConnected: boolean;
  sendToServer: SendToServer;
  onChooseManager(manager: ManagerPortrait | null): void;
  // Null when there can be no invites.
  readInviteCode(): Promise<string | null>;
  onPractise(): void;
  // Whoever invited them, while that player has no game to sit down in.
  awaitedInviter?: string;
}) {
  const gamesBeingCreated = lobbyState?.gamesBeingCreated ?? [];
  const joinedGame = gamesBeingCreated.find((game) =>
    game.players.some(({ id }) => id === player.id),
  );
  // They closed or refreshed the app during a game, and it is still going on.
  const gameToRejoin = gamesBeingPlayed.find((game) =>
    game.players.some(({ id }) => id === player.id),
  );
  const othersInGame = joinedGame?.players.filter(({ id }) => id !== player.id) ?? [];
  const isInGame = joinedGame !== undefined;
  const { createGameButtonReference, joinedGameHeadingReference } = useFocusAfterJoining(isInGame);

  return (
    <LobbyScreen
      lobbyState={lobbyState}
      globalChat={globalChat}
      isConnected={isConnected}
      onLeave={() => sendToServer("leaveLobby")}
      onSendMessage={(message) => sendToServer("sendGlobalChatMessage", message)}
      managerPicker={
        <ManagerPicker
          chosenManager={
            lobbyState?.onlinePlayers.find(({ id }) => id === player.id)?.chosenManager
          }
          takenManagers={othersInGame.flatMap(({ chosenManager }) => chosenManager ?? [])}
          isConnected={isConnected}
          onChooseManager={onChooseManager}
        />
      }
      inviteButton={
        <InviteFriends
          isConnected={isConnected}
          readInviteCode={readInviteCode}
          onOpen={() => {
            // So that whoever follows the link has somewhere to sit.
            if (!isInGame) sendToServer("createGame");
            sendToServer("recordStep", "invite-opened", null);
          }}
          onSent={(way) => sendToServer("recordStep", "invite-sent", way)}
        />
      }
      // The guide explains the game they have joined.
      guideButton={
        <GuideGameMode value={joinedGame?.gameMode ?? "advanced"}>
          <HowTheGameWorksButton />
        </GuideGameMode>
      }
      createGameButton={
        lobbyState !== undefined &&
        !isInGame && (
          <NeonSignButton
            ref={createGameButtonReference}
            sign={createGameSignPicture}
            words="Create Game"
            disabled={!isConnected}
            onClick={() => sendToServer("createGame")}
          />
        )
      }
    >
      {awaitedInviter !== undefined && !isInGame && (
        <LobbyMessage>
          {awaitedInviter} isn’t setting up a game right now. You get a seat as soon as they do.
        </LobbyMessage>
      )}
      {(!isInGame || joinedGame.creator.id !== player.id) && (
        <OutlineButton data-practise="" onClick={onPractise}>
          Practise betting
        </OutlineButton>
      )}
      {gameToRejoin !== undefined && !isInGame && (
        <GamePanel game={gameToRejoin} playerId={player.id} rosterHeading="Playing now">
          <NeonButton
            colour="pink"
            aria-label={`Rejoin ${gameToRejoin.creator.name}’s game`}
            disabled={!isConnected}
            onClick={() => sendToServer("rejoinGame")}
          >
            Rejoin
          </NeonButton>
        </GamePanel>
      )}
      {(joinedGame === undefined ? gamesBeingCreated : [joinedGame]).map((game) => (
        <GamePanel
          key={game.id}
          game={game}
          playerId={player.id}
          gameIdsOnDisplays={lobbyState?.gameIdsOnDisplays}
          headingReference={game === joinedGame ? joinedGameHeadingReference : undefined}
          gameMode={game.gameMode}
          settings={
            game.creator.id === player.id && (
              <>
                <GameModePicker
                  chosenMode={game.gameMode}
                  isConnected={isConnected}
                  onChoose={(gameMode) => sendToServer("chooseGameMode", gameMode)}
                />
                <FighterModelsPicker
                  chosenModels={game.fighterModels}
                  isConnected={isConnected}
                  onChoose={(fighterModels) => sendToServer("chooseFighterModels", fighterModels)}
                />
              </>
            )
          }
        >
          <GameButtons
            game={game}
            playerId={player.id}
            isConnected={isConnected}
            sendToServer={sendToServer}
          />
        </GamePanel>
      ))}
    </LobbyScreen>
  );
}

// The host can start or cancel their game, a player who has joined can leave it, and anybody else can
// join it.
function GameButtons({
  game,
  playerId,
  isConnected,
  sendToServer,
}: {
  game: GameBeingCreated;
  playerId: string;
  isConnected: boolean;
  sendToServer: SendToServer;
}) {
  if (game.creator.id === playerId) {
    return (
      <>
        <OutlineButton disabled={!isConnected} onClick={() => sendToServer("leaveGame")}>
          Cancel
        </OutlineButton>
        <NeonButton colour="pink" disabled={!isConnected} onClick={() => sendToServer("startGame")}>
          Start
        </NeonButton>
      </>
    );
  }
  if (game.players.some(({ id }) => id === playerId)) {
    return (
      <OutlineButton isAlone disabled={!isConnected} onClick={() => sendToServer("leaveGame")}>
        Leave
      </OutlineButton>
    );
  }
  return (
    <NeonButton
      colour="blue"
      aria-label={`Join ${game.creator.name}’s game`}
      disabled={!isConnected}
      onClick={() => sendToServer("joinGame", game.id)}
    >
      Join
    </NeonButton>
  );
}

// The button that was pressed has gone, so focus moves to what replaced it.
function useFocusAfterJoining(isInGame: boolean) {
  const createGameButtonReference = useRef<HTMLButtonElement>(null);
  const joinedGameHeadingReference = useRef<HTMLHeadingElement>(null);
  const wasInGame = useRef(isInGame);

  useEffect(() => {
    if (wasInGame.current === isInGame) return;
    wasInGame.current = isInGame;
    // Somebody typing a message keeps their place, such as when the host cancels the game.
    if (document.activeElement instanceof HTMLInputElement) return;
    (isInGame ? joinedGameHeadingReference : createGameButtonReference).current?.focus();
  }, [isInGame]);

  return { createGameButtonReference, joinedGameHeadingReference };
}
