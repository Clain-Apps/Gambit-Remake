import type { GameRoster, Player } from "../player";

export type GameBeingCreated = GameRoster & { id: string };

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
