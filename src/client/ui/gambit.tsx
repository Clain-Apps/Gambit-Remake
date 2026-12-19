"use client";

import { useState } from "react";
import { useServerConnection } from "@/client/server-communications/use-server-connection";
import type { Player } from "@/shared-types/player";
import { InGame } from "./in-game/in-game";
import { LandingPage } from "./landing-page/landing-page";
import { PreGameLobby } from "./pre-game-lobby/pre-game-lobby";

// Chooses the screen: landing page, then the lobby, then the game.
export function Gambit() {
  const [player, setPlayer] = useState<Player>();

  function enterLobby(name: string): void {
    setPlayer({ id: crypto.randomUUID(), name });
  }

  if (player === undefined) return <LandingPage onEnterLobby={enterLobby} />;
  return <ConnectedPlayer player={player} />;
}

function ConnectedPlayer({ player }: { player: Player }) {
  const serverConnection = useServerConnection(player);
  const { gameView, setReady, stopGame, returnToLobby } = serverConnection;

  if (gameView === undefined) {
    return <PreGameLobby player={player} serverConnection={serverConnection} />;
  }

  return (
    <InGame
      gameView={gameView}
      playerId={player.id}
      onSetReady={setReady}
      onStopGame={stopGame}
      onReturnToLobby={returnToLobby}
    />
  );
}
