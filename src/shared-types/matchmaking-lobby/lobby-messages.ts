import type { Player } from "../player";
import type { LobbyState } from "./lobby-state";

export type MessagesToLobby = {
  // Answers whether the player was let in.
  enterLobby: (playerName: string, onAnswer: (hasEntered: boolean) => void) => void;
  leaveLobby: () => void;
  createGame: () => void;
  joinGame: (gameId: string) => void;
  leaveGame: () => void;
  startGame: () => void;
  sendGlobalChatMessage: (message: string) => void;
};

export type MessagesFromLobby = {
  // Who the client is in the lobby, or null when they have not set their name.
  playerUpdated: (player: Player | null) => void;
  lobbyStateUpdated: (lobbyState: LobbyState) => void;
};
