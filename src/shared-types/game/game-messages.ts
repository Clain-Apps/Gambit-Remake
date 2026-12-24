import type { CommandAnswer, ManagerCommand } from "./manager-command";
import type { PlayerGameView } from "./player-game-view";

export type MessagesToGame = {
  // This browser has the pictures it needs, so the first week need not wait for it any longer.
  arriveInGame: () => void;
  // The week number stops a late message from readying a player up for a week they have not seen.
  setReady: (isReady: boolean, weekNumber: number) => void;
  sendManagerCommand: (command: ManagerCommand, onAnswer: (answer: CommandAnswer) => void) => void;
  // Only counts while that player is disconnected. A vote can be taken back.
  voteToDropPlayer: (playerId: string, isInFavour: boolean) => void;
};

export type MessagesFromGame = {
  // Null when the client is not in a game.
  gameViewUpdated: (gameView: PlayerGameView | null) => void;
};
