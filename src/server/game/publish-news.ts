import type {
  FighterNewsEvent,
  FightNewsEvent,
  ManagerNewsEvent,
} from "@/shared-types/game/newspaper";
import type { Fighter, GameState } from "./game-state";

// Everyone reads this in the pre-fight news. It must never name who is behind a secret crime.

// write-newspapers.ts finds the words, once it is known how often the same thing happened.
export function publishFighterNews(
  gameState: GameState,
  event: FighterNewsEvent,
  fighter: Fighter,
): void {
  gameState.preFightNews.push({ event, fighterId: fighter.id });
}

export function publishManagerNews(
  gameState: GameState,
  event: ManagerNewsEvent,
  headline: string,
  message: string,
): void {
  gameState.preFightNews.push({ event, headline, message });
}

export function publishFightNews(
  gameState: GameState,
  event: FightNewsEvent,
  headline: string,
  message: string,
): void {
  gameState.preFightNews.push({ event, headline, message });
}
