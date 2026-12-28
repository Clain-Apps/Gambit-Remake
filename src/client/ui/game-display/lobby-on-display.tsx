import { stopBeingGameDisplay } from "@/client/server-communications/remembered-display";
import type { DisplayConnection } from "@/client/server-communications/use-display-connection";
import { GamePanel } from "@/client/ui/matchmaking-lobby/game-panel";
import { LobbyMessage, LobbyScreen } from "@/client/ui/matchmaking-lobby/lobby-screen";
import { NeonButton } from "@/client/ui/matchmaking-lobby/neon-button";
import { OutlineButton } from "@/client/ui/matchmaking-lobby/outline-button";

// The same lobby as on the phones. The only thing to do here is to join a game to show it, which can
// also be one that has already started.
export function LobbyOnDisplay({
  isConnected,
  lobbyState,
  globalChat,
  gamesBeingPlayed,
  watchedGameId,
  watchGame,
}: DisplayConnection) {
  const gamesToWatch = [
    ...(lobbyState?.gamesBeingCreated ?? []).map((game) => ({
      game,
      heading: "Joined players",
      gameMode: game.gameMode,
    })),
    ...gamesBeingPlayed.map((game) => ({ game, heading: "Playing now", gameMode: undefined })),
  ];
  // A game that was called off is no longer in the list, so the choice comes back.
  const watched = gamesToWatch.find(({ game }) => game.id === watchedGameId);

  return (
    <LobbyScreen
      lobbyState={lobbyState}
      globalChat={globalChat}
      isConnected={isConnected}
      onLeave={stopBeingGameDisplay}
    >
      {lobbyState !== undefined && gamesToWatch.length === 0 && (
        <LobbyMessage>No games yet. Create one on a phone, and it appears here.</LobbyMessage>
      )}
      {(watched === undefined ? gamesToWatch : [watched]).map(({ game, heading, gameMode }) => (
        <GamePanel
          key={game.id}
          game={game}
          rosterHeading={heading}
          gameMode={gameMode}
          gameIdsOnDisplays={lobbyState?.gameIdsOnDisplays}
        >
          {watched === undefined ? (
            <NeonButton
              colour="blue"
              aria-label={`Join ${game.creator.name}’s game`}
              disabled={!isConnected}
              onClick={() => watchGame(game.id)}
            >
              Join
            </NeonButton>
          ) : (
            <OutlineButton isAlone disabled={!isConnected} onClick={() => watchGame(null)}>
              Leave
            </OutlineButton>
          )}
        </GamePanel>
      ))}
      {watched !== undefined && (
        <LobbyMessage>Waiting for {watched.game.creator.name} to start</LobbyMessage>
      )}
    </LobbyScreen>
  );
}
