import type { GameState } from "../game-state";
import { shuffle } from "../shuffle";

export function setUpNewWeek(gameState: GameState): void {
  gameState.weekNumber += 1;
  // Placeholder matchup: any two fighters, with no schedule.
  gameState.weekFighters = shuffle(gameState.fighters).slice(0, 2);
}
