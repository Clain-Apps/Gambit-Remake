import { setTimeout as waitMilliseconds } from "node:timers/promises";
import type { CommandAnswer, ManagerCommand } from "@/shared-types/game/manager-command";
import type { GameDisplayView } from "@/shared-types/game/game-display-view";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { GameRoster, Player } from "@/shared-types/player";
import { createGameDisplayView } from "./create-game-display-view";
import { createPlayerGameView } from "./create-player-game-view";
import { findManager } from "./find-in-game";
import { setUpGame } from "./game-setup/set-up-game";
import { carryOutCommand } from "./manager-decisions/carry-out-command";
import { waitForManagersToArrive } from "./wait-for-managers-to-arrive";
import { runWeekLoop } from "./week-loop/run-week-loop";

export type SendGameView = (playerId: string, gameView: PlayerGameView) => void;
export type ShowOnDisplays = (gameDisplayView: GameDisplayView) => void;

export type Game = {
  hasPlayer(playerId: string): boolean;
  // Who plays, with whoever started it.
  readRoster(): GameRoster;
  readGameView(playerId: string): PlayerGameView;
  readGameDisplayView(): GameDisplayView;
  runUntilGameOver(): Promise<void>;
  arrive(playerId: string): void;
  setReady(playerId: string, isReady: boolean, weekNumber: number): void;
  carryOutCommand(playerId: string, command: ManagerCommand): CommandAnswer;
  stop(playerId: string): void;
};

export function createGame(
  hostId: string,
  players: Player[],
  sendGameView: SendGameView,
  showOnDisplays: ShowOnDisplays,
): Game {
  const gameState = setUpGame(hostId, players);
  const stopController = new AbortController();
  const { signal } = stopController;

  function hasPlayer(playerId: string): boolean {
    return findManager(gameState, playerId) !== undefined;
  }

  function readGameView(playerId: string): PlayerGameView {
    return createPlayerGameView(gameState, playerId);
  }

  function readRoster(): GameRoster {
    const players = gameState.managers.map(({ id, name }) => ({ id, name }));
    return { creator: players.find(({ id }) => id === hostId) ?? players[0], players };
  }

  function readGameDisplayView(): GameDisplayView {
    return createGameDisplayView(gameState);
  }

  function announceGameState(): void {
    for (const { id } of gameState.managers) sendGameView(id, readGameView(id));
    showOnDisplays(readGameDisplayView());
  }

  async function wait(seconds: number): Promise<void> {
    await waitMilliseconds(seconds * 1000, undefined, { signal });
  }

  async function runUntilGameOver(): Promise<void> {
    try {
      const stageTools = { wait, announceGameState };
      await waitForManagersToArrive(gameState, stageTools);
      await runWeekLoop(gameState, stageTools);
    } catch (error) {
      // Stopping a game rejects its current wait, which is how the week loop ends early.
      if (!signal.aborted) console.error("A game ended because its week loop failed.", error);
    }
    gameState.weekStage = "game-over";
    announceGameState();
  }

  function arrive(playerId: string): void {
    const manager = findManager(gameState, playerId);
    if (manager === undefined || manager.hasArrived) return;
    manager.hasArrived = true;
    announceGameState();
  }

  function setReady(playerId: string, isReady: boolean, weekNumber: number): void {
    const manager = findManager(gameState, playerId);
    if (manager === undefined || manager.hasGivenUp) return;
    if (gameState.weekStage !== "manager-options" || gameState.weekNumber !== weekNumber) return;
    manager.isReady = isReady;
    announceGameState();
  }

  function carryOutPlayerCommand(playerId: string, command: ManagerCommand): CommandAnswer {
    const answer = carryOutCommand(gameState, playerId, command);
    if (answer.isAccepted) announceGameState();
    return answer;
  }

  // Only the host can stop the game.
  function stop(playerId: string): void {
    if (playerId === gameState.hostId) stopController.abort();
  }

  return {
    hasPlayer,
    readRoster,
    readGameView,
    readGameDisplayView,
    runUntilGameOver,
    arrive,
    setReady,
    carryOutCommand: carryOutPlayerCommand,
    stop,
  };
}
