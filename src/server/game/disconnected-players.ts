import type { GamePause } from "@/shared-types/game/game-pause";
import { dropManager } from "./drop-manager";
import { findManager } from "./find-in-game";
import { isGamePaused, pauseGameClock, resumeGameClock } from "./game-clock";
import type { GameState, Manager } from "./game-state";

// The game waits for anybody who loses their connection. The others can vote to go on without them, which
// takes every one of them. Like the original game, except that somebody who has given up only watches:
// nobody waits for them, and they have no vote.

export function disconnectPlayer(gameState: GameState, playerId: string): void {
  const manager = findManager(gameState, playerId);
  if (manager === undefined || manager.hasGivenUp) return;
  if (isDisconnected(gameState, playerId)) return;
  gameState.disconnectedPlayers.push({ id: playerId, votersToDrop: new Set() });
  forgetVotes(gameState);
  pauseGameClock(gameState);
}

export function reconnectPlayer(gameState: GameState, playerId: string): void {
  if (!isDisconnected(gameState, playerId)) return;
  forgetVotes(gameState);
  stopWaitingFor(gameState, playerId);
}

export function voteToDropPlayer(
  gameState: GameState,
  voterId: string,
  playerId: string,
  isInFavour: boolean,
): void {
  const disconnectedPlayer = gameState.disconnectedPlayers.find(({ id }) => id === playerId);
  const voters = listVoters(gameState);
  if (disconnectedPlayer === undefined || !voters.some(({ id }) => id === voterId)) return;

  const { votersToDrop } = disconnectedPlayer;
  if (isInFavour) votersToDrop.add(voterId);
  else votersToDrop.delete(voterId);
  if (!voters.every(({ id }) => votersToDrop.has(id))) return;

  dropPlayer(gameState, playerId);
}

// Takes a player out of the game for good, and goes on without them.
export function dropPlayer(gameState: GameState, playerId: string): void {
  dropManager(gameState, playerId);
  stopWaitingFor(gameState, playerId);
}

export function hasEverybodyLeft(gameState: GameState): boolean {
  return isGamePaused(gameState) && listVoters(gameState).length === 0;
}

export function createGamePause(gameState: GameState): GamePause | null {
  const { disconnectedPlayers } = gameState;
  if (!isGamePaused(gameState)) return null;
  return {
    disconnectedPlayers: disconnectedPlayers.flatMap(({ id }) => {
      const manager = findManager(gameState, id);
      return manager === undefined ? [] : [{ id, name: manager.name }];
    }),
    votingPlayers: listVoters(gameState).map(({ id, name }) => ({
      id,
      name,
      votesToDrop: disconnectedPlayers
        .filter(({ votersToDrop }) => votersToDrop.has(id))
        .map((disconnectedPlayer) => disconnectedPlayer.id),
    })),
  };
}

function listVoters(gameState: GameState): Manager[] {
  return gameState.managers.filter(
    ({ id, hasGivenUp }) => !hasGivenUp && !isDisconnected(gameState, id),
  );
}

function isDisconnected({ disconnectedPlayers }: GameState, playerId: string): boolean {
  return disconnectedPlayers.some(({ id }) => id === playerId);
}

// Somebody coming or going changes who has to agree, so everybody is asked again.
function forgetVotes({ disconnectedPlayers }: GameState): void {
  for (const { votersToDrop } of disconnectedPlayers) votersToDrop.clear();
}

function stopWaitingFor(gameState: GameState, playerId: string): void {
  gameState.disconnectedPlayers = gameState.disconnectedPlayers.filter(({ id }) => id !== playerId);
  if (gameState.disconnectedPlayers.length === 0) resumeGameClock(gameState);
}
