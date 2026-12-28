import { setTimeout as waitMilliseconds } from "node:timers/promises";
import type { FighterModelChoice } from "@/shared-types/game/fighter-look";
import type { CommandAnswer, ManagerCommand } from "@/shared-types/game/manager-command";
import type { GameMode } from "@/shared-types/game/game-mode";
import type { GameDisplayView } from "@/shared-types/game/game-display-view";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import type { GameRoster, Player } from "@/shared-types/player";
import { createGameDisplayView } from "./create-game-display-view";
import { createPlayerGameView } from "./create-player-game-view";
import {
  disconnectPlayer,
  dropPlayer,
  hasEverybodyLeft,
  reconnectPlayer,
  voteToDropPlayer,
} from "./disconnected-players";
import { findManager } from "./find-in-game";
import { isGamePaused, readGameTime, resumeGameClock } from "./game-clock";
import { gameSettings } from "./game-settings";
import { setUpGame } from "./game-setup/set-up-game";
import { carryOutCommand } from "./manager-decisions/carry-out-command";
import { waitForManagersToArrive } from "./wait-for-managers-to-arrive";
import { runWeekLoop } from "./week-loop/run-week-loop";

// How often a paused game looks whether it can go on.
const pauseCheckMilliseconds = 250;

export type SendGameView = (playerId: string, gameView: PlayerGameView) => void;
export type ShowOnDisplays = (gameDisplayView: GameDisplayView) => void;

export type Game = {
  hasPlayer(playerId: string): boolean;
  // Who plays, with whoever started it.
  readRoster(): GameRoster;
  readGameView(playerId: string): PlayerGameView;
  readGameDisplayView(): GameDisplayView;
  announceGameState(): void;
  runUntilGameOver(): Promise<void>;
  arrive(playerId: string): void;
  setReady(playerId: string, isReady: boolean, weekNumber: number): void;
  carryOutCommand(playerId: string, command: ManagerCommand): CommandAnswer;
  disconnect(playerId: string): void;
  reconnect(playerId: string): void;
  voteToDrop(voterId: string, playerId: string, isInFavour: boolean): void;
  // For good, because they play in another game now.
  leave(playerId: string): void;
  // Ends the game early.
  stop(): void;
};

export function createGame(
  hostId: string,
  players: Player[],
  sendGameView: SendGameView,
  showOnDisplays: ShowOnDisplays,
  readIsOnGameDisplay: () => boolean,
  fighterModels: FighterModelChoice = "latest",
  gameMode: GameMode = "advanced",
): Game {
  const gameState = setUpGame(players, fighterModels, gameMode);
  const stopController = new AbortController();
  const { signal } = stopController;
  let abandonmentTimer: NodeJS.Timeout | undefined;

  function hasPlayer(playerId: string): boolean {
    return findManager(gameState, playerId) !== undefined;
  }

  function readGameView(playerId: string): PlayerGameView {
    return createPlayerGameView(gameState, playerId, readIsOnGameDisplay());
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

  // Waits in the game's own time, so a pause makes it longer.
  async function wait(seconds: number): Promise<void> {
    const endsAt = readGameTime(gameState) + seconds * 1000;
    let millisecondsLeft = seconds * 1000;
    while (millisecondsLeft > 0) {
      const milliseconds = isGamePaused(gameState) ? pauseCheckMilliseconds : millisecondsLeft;
      await waitMilliseconds(milliseconds, undefined, { signal });
      millisecondsLeft = endsAt - readGameTime(gameState);
    }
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
    clearTimeout(abandonmentTimer);
    gameState.weekStage = "game-over";
    // Nobody has to be waited for any more.
    gameState.disconnectedPlayers = [];
    resumeGameClock(gameState);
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
    if (manager === undefined || manager.hasGivenUp || isGamePaused(gameState)) return;
    if (gameState.weekStage !== "manager-options" || gameState.weekNumber !== weekNumber) return;
    manager.isReady = isReady;
    announceGameState();
  }

  function carryOutPlayerCommand(playerId: string, command: ManagerCommand): CommandAnswer {
    if (isGamePaused(gameState)) return { isAccepted: false, reason: "The game is paused." };
    const answer = carryOutCommand(gameState, playerId, command);
    if (answer.isAccepted) announceGameState();
    return answer;
  }

  function disconnect(playerId: string): void {
    disconnectPlayer(gameState, playerId);
    stopOnceAbandoned();
    announceGameState();
  }

  function reconnect(playerId: string): void {
    reconnectPlayer(gameState, playerId);
    stopOnceAbandoned();
    announceGameState();
  }

  function leave(playerId: string): void {
    dropPlayer(gameState, playerId);
    if (gameState.managers.length === 0) stop();
    else stopOnceAbandoned();
    announceGameState();
  }

  function stopOnceAbandoned(): void {
    if (hasEverybodyLeft(gameState)) {
      abandonmentTimer ??= setTimeout(stop, gameSettings.abandonedGameSeconds * 1000);
      return;
    }
    clearTimeout(abandonmentTimer);
    abandonmentTimer = undefined;
  }

  function voteToDrop(voterId: string, playerId: string, isInFavour: boolean): void {
    voteToDropPlayer(gameState, voterId, playerId, isInFavour);
    announceGameState();
  }

  function stop(): void {
    stopController.abort();
  }

  return {
    hasPlayer,
    readRoster,
    readGameView,
    readGameDisplayView,
    announceGameState,
    runUntilGameOver,
    arrive,
    setReady,
    carryOutCommand: carryOutPlayerCommand,
    disconnect,
    reconnect,
    voteToDrop,
    leave,
    stop,
  };
}
