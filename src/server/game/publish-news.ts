import type { GameState } from "./game-state";

// Everyone reads this in the pre-fight news. It must never name who is behind a secret crime.
export function publishNews(gameState: GameState, headline: string, message: string): void {
  gameState.preFightNews.push({ id: crypto.randomUUID(), headline, message });
}
