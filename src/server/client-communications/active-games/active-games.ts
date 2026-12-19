import { setTimeout as waitMilliseconds } from "node:timers/promises";
import type { GameBeingCreated } from "@/shared-types/communications/lobby-state";
import type { GameState } from "@/shared-types/game/game-state";
import { setUpGame } from "../../game/game-setup/set-up-game";
import { runWeekLoop } from "../../game/week-loop-controller/run-week-loop";

export type ActiveGames = {
  startGame(
    game: GameBeingCreated,
    broadcastGameState: (gameState: GameState) => void,
  ): Promise<void>;
  setReady(playerId: string, isReady: boolean): void;
  stopGame(playerId: string): void;
  findGameState(playerId: string): GameState | undefined;
};

type ActiveGame = {
  gameState: GameState;
  stopController: AbortController;
  announceGameState(): void;
};

export function createActiveGames(): ActiveGames {
  const activeGames = new Set<ActiveGame>();

  function findActiveGame(playerId: string): ActiveGame | undefined {
    return [...activeGames].find(({ gameState }) =>
      gameState.players.some((player) => player.id === playerId),
    );
  }

  // Resolves when the game is over.
  async function startGame(
    game: GameBeingCreated,
    broadcastGameState: (gameState: GameState) => void,
  ): Promise<void> {
    const gameState = setUpGame(game.creator.id, game.players);
    const stopController = new AbortController();
    const { signal } = stopController;

    function announceGameState(): void {
      broadcastGameState(gameState);
    }

    async function wait(seconds: number): Promise<void> {
      await waitMilliseconds(seconds * 1000, undefined, { signal });
    }

    const activeGame: ActiveGame = { gameState, stopController, announceGameState };
    activeGames.add(activeGame);
    try {
      await runWeekLoop(gameState, { wait, announceGameState });
    } catch (error) {
      // Stopping a game rejects its current wait, which is how the week loop ends early.
      if (!signal.aborted) console.error("A game ended because its week loop failed.", error);
    }
    activeGames.delete(activeGame);
    gameState.weekStage = "game-over";
    announceGameState();
  }

  function setReady(playerId: string, isReady: boolean): void {
    const activeGame = findActiveGame(playerId);
    if (activeGame?.gameState.weekStage !== "manager-options") return;
    const player = activeGame.gameState.players.find(({ id }) => id === playerId);
    if (player === undefined) return;
    player.isReady = isReady;
    activeGame.announceGameState();
  }

  function stopGame(playerId: string): void {
    const activeGame = findActiveGame(playerId);
    if (activeGame?.gameState.hostId === playerId) activeGame.stopController.abort();
  }

  function findGameState(playerId: string): GameState | undefined {
    return findActiveGame(playerId)?.gameState;
  }

  return { startGame, setReady, stopGame, findGameState };
}
