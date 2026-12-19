import { useServerConnection } from "@/client/server-communications/use-server-connection";
import type { LobbyPlayer } from "@/shared-types/communications/lobby-state";
import { InGame } from "./in-game/in-game";
import { PreGameLobby } from "./landing-page/pre-game-lobby/pre-game-lobby";

export function ConnectedPlayer({ player }: { player: LobbyPlayer }) {
  const serverConnection = useServerConnection(player);
  const { gameState, setReady, stopGame, returnToLobby } = serverConnection;

  if (gameState === undefined) {
    return <PreGameLobby player={player} serverConnection={serverConnection} />;
  }

  return (
    <InGame
      gameState={gameState}
      playerId={player.id}
      onSetReady={setReady}
      onStopGame={stopGame}
      onReturnToLobby={returnToLobby}
    />
  );
}
