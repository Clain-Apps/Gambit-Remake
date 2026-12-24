import type { GameDisplayView } from "../game/game-display-view";
import type { GameRoster } from "../player";

// A display sees the lobby like everybody in it, and these games besides.
export type GameBeingPlayed = GameRoster & { id: string };

// All that a display can ask for. It has no player, so it can change nothing in a game.
export type MessagesFromDisplay = {
  // Null goes back to choosing a game.
  watchGame: (gameId: string | null) => void;
};

export type MessagesToDisplay = {
  gamesBeingPlayedUpdated: (gamesBeingPlayed: GameBeingPlayed[]) => void;
  // Null when the game has not started, or is gone.
  gameDisplayViewUpdated: (gameDisplayView: GameDisplayView | null) => void;
};
