import type { GameDisplayView } from "../game/game-display-view";

// A game that a display can show, whether it is still in the lobby or already being played.
export type GameToWatch = {
  id: string;
  playerNames: string[];
  hasStarted: boolean;
};

// All that a display can ask for. It has no player, so it can change nothing in a game.
export type MessagesFromDisplay = {
  // Null goes back to choosing a game.
  watchGame: (gameId: string | null) => void;
};

export type MessagesToDisplay = {
  gamesToWatchUpdated: (gamesToWatch: GameToWatch[]) => void;
  // Null when the game has not started, or is gone.
  gameDisplayViewUpdated: (gameDisplayView: GameDisplayView | null) => void;
};
