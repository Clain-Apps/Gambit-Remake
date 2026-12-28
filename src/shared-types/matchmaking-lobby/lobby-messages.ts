import type { FighterModelChoice } from "../game/fighter-look";
import type { GameMode } from "../game/game-mode";
import type { ManagerPortrait } from "../game/portrait";
import type { Player } from "../player";
import type { LobbyState } from "./lobby-state";

export type ChatMessage = {
  id: string;
  playerName: string;
  message: string;
};

export type MessagesToLobby = {
  // Answers whether the player was let in.
  enterLobby: (playerName: string, onAnswer: (hasEntered: boolean) => void) => void;
  leaveLobby: () => void;
  // Null leaves it to the game.
  chooseManager: (manager: ManagerPortrait | null) => void;
  createGame: () => void;
  joinGame: (gameId: string) => void;
  leaveGame: () => void;
  // Only the host's choice counts.
  chooseFighterModels: (fighterModels: FighterModelChoice) => void;
  chooseGameMode: (gameMode: GameMode) => void;
  startGame: () => void;
  sendGlobalChatMessage: (message: string) => void;
};

export type MessagesFromLobby = {
  // Who the client is in the lobby, or null when they have not set their name.
  playerUpdated: (player: Player | null) => void;
  lobbyStateUpdated: (lobbyState: LobbyState) => void;
  // Passed on to everybody connected, and not kept by the server.
  globalChatMessageSent: (chatMessage: ChatMessage) => void;
};
