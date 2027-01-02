import type { MessagesToLabDoor } from "../developer-labs/lab-door";
import type { MessagesFromGame, MessagesToGame } from "../game/game-messages";
import type { MessagesFromDisplay, MessagesToDisplay } from "../game-display/display-messages";
import type { MessagesFromLab, MessagesToLab } from "../manager-options-lab/lab-messages";
import type { MessagesFromLobby, MessagesToLobby } from "../matchmaking-lobby/lobby-messages";
import type { MessagesToConnectionsLab } from "../player-connections-lab/lab-messages";
import type { MessagesToJourney } from "../player-journey/journey-steps";
import type { MessagesFromAccounts, MessagesToAccounts } from "../player-accounts/account-messages";

export type MessagesToServer = MessagesToConnection &
  MessagesToLobby &
  MessagesToAccounts &
  MessagesToJourney &
  MessagesToGame &
  MessagesFromDisplay &
  MessagesToLab &
  MessagesToConnectionsLab &
  MessagesToLabDoor;
export type MessagesToClient = MessagesFromConnection &
  MessagesFromLobby &
  MessagesFromAccounts &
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
  // The player has gone on on another page, and this connection is about to be closed.
  playingElsewhere: () => void;
};
