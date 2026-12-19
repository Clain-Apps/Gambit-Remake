import { setTimeout as waitMilliseconds } from "node:timers/promises";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { Player } from "@/shared-types/player";
import { createPlayerGameView } from "./create-player-game-view";
import { setUpGame } from "./game-setup/set-up-game";
import { runWeekLoop } from "./week-loop/run-week-loop";

export type SendGameView = (playerId: string, gameView: PlayerGameView) => void;

export type Game = {
  hasPlayer(playerId: string): boolean;
  readGameView(playerId: string): PlayerGameView;
  runUntilGameOver(): Promise<void>;
  setReady(playerId: string, isReady: boolean): void;
  stop(playerId: string): void;
};

// The entry to the game module: code outside server/game uses a game only through this.
export function createGame(hostId: string, players: Player[], sendGameView: SendGameView): Game {
  const gameState = setUpGame(hostId, players);
  const stopController = new AbortController();
  const { signal } = stopController;

  function findPlayer(playerId: string) {
    return gameState.players.find((player) => player.id === playerId);
  }

  function hasPlayer(playerId: string): boolean {
    return findPlayer(playerId) !== undefined;
  }

  function readGameView(playerId: string): PlayerGameView {
    return createPlayerGameView(gameState, playerId);
  }

  function announceGameState(): void {
    for (const { id } of gameState.players) sendGameView(id, readGameView(id));
  }

  async function wait(seconds: number): Promise<void> {
    await waitMilliseconds(seconds * 1000, undefined, { signal });
  }

  async function runUntilGameOver(): Promise<void> {
    try {
      await runWeekLoop(gameState, { wait, announceGameState });
    } catch (error) {
      // Stopping a game rejects its current wait, which is how the week loop ends early.
      if (!signal.aborted) console.error("A game ended because its week loop failed.", error);
    }
    gameState.weekStage = "game-over";
    announceGameState();
  }

  function setReady(playerId: string, isReady: boolean): void {
    const player = findPlayer(playerId);
    if (player === undefined || gameState.weekStage !== "manager-options") return;
    player.isReady = isReady;
    announceGameState();
  }

  // Only the host can stop the game.
  function stop(playerId: string): void {
    if (playerId === gameState.hostId) stopController.abort();
  }

  return { hasPlayer, readGameView, runUntilGameOver, setReady, stop };
}
