import type { CommandAnswer, ManagerCommand } from "./manager-command";
import type { PlayerGameView } from "./player-game-view";

export type MessagesToGame = {
  // The week number stops a late message from readying a player up for a week they have not seen.
  setReady: (isReady: boolean, weekNumber: number) => void;
  sendManagerCommand: (command: ManagerCommand, onAnswer: (answer: CommandAnswer) => void) => void;
  stopGame: () => void;
};

export type MessagesFromGame = {
  // Null when the client is not in a game.
  gameViewUpdated: (gameView: PlayerGameView | null) => void;
};
