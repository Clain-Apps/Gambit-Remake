import type { MessagesFromGame, MessagesToGame } from "../game/game-messages";
import type { MessagesFromDisplay, MessagesToDisplay } from "../game-display/display-messages";
import type { MessagesFromLobby, MessagesToLobby } from "../matchmaking-lobby/lobby-messages";

export type MessagesToServer = MessagesToLobby & MessagesToGame & MessagesFromDisplay;
export type MessagesToClient = MessagesFromConnection &
  MessagesFromLobby &
  MessagesFromGame &
  MessagesToDisplay;

type MessagesFromConnection = {
  // Sent first on every connection. A different id than before means the server has restarted.
  serverIdentified: (serverStartId: string) => void;
};
