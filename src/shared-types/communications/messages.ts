import type { MessagesFromGame, MessagesToGame } from "../game/game-messages";
import type { MessagesFromLobby, MessagesToLobby } from "../matchmaking-lobby/lobby-messages";

export type MessagesToServer = MessagesToLobby & MessagesToGame;
export type MessagesToClient = MessagesFromLobby & MessagesFromGame;
