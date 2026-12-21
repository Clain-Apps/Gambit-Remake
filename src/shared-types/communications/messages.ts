import type { MessagesFromGame, MessagesToGame } from "../game/game-messages";
import type { MessagesFromLobby, MessagesToLobby } from "../matchmaking-lobby/lobby-messages";

export type MessagesToServer = MessagesToLobby & MessagesToGame;
export type MessagesToClient = MessagesFromConnection & MessagesFromLobby & MessagesFromGame;

type MessagesFromConnection = {
  // Sent first on every connection. A different id than before means the server has restarted.
  serverIdentified: (serverStartId: string) => void;
};
