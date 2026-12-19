import type { Player } from "../player";

export type GameBeingCreated = {
  id: string;
  creator: Player;
  players: Player[];
};

export type ChatMessage = {
  id: string;
  playerName: string;
  message: string;
};

export type LobbyState = {
  onlinePlayers: Player[];
  gamesBeingCreated: GameBeingCreated[];
  globalChat: ChatMessage[];
};
