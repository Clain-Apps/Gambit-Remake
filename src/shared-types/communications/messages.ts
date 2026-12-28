import type { MessagesFromGame, MessagesToGame } from "../game/game-messages";
import type { MessagesFromDisplay, MessagesToDisplay } from "../game-display/display-messages";
import type { MessagesFromLab, MessagesToLab } from "../manager-options-lab/lab-messages";
import type { MessagesFromLobby, MessagesToLobby } from "../matchmaking-lobby/lobby-messages";

export type MessagesToServer = MessagesToConnection &
  MessagesToLobby &
  MessagesToGame &
  MessagesFromDisplay &
  MessagesToLab;
export type MessagesToClient = MessagesFromConnection &
  MessagesFromLobby &
  MessagesFromGame &
  MessagesToDisplay &
  MessagesFromLab;

type MessagesToConnection = {
  // Answered with the server's clock, in milliseconds.
  readServerTime: (onAnswer: (serverTime: number) => void) => void;
};

type MessagesFromConnection = {
  // Sent first on every connection. A different id than before means the server has restarted.
  serverIdentified: (serverStartId: string) => void;
};
