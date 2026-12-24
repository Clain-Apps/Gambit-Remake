import type { GameState } from "../game-state";

// The last manager who has not given up wins, unless they were alone from the start.
export function declareDefaultVictory(gameState: GameState): void {
  const { managers, hasStartedAlone } = gameState;
  const remainingManagers = managers.filter(({ hasGivenUp }) => !hasGivenUp);
  if (hasStartedAlone || remainingManagers.length !== 1) return;
  const [{ id, name }] = remainingManagers;
  gameState.victory = { kind: "default", playerId: id, playerName: name };
}
