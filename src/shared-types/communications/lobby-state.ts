export type LobbyPlayer = {
  id: string;
  name: string;
};

export type GameBeingCreated = {
  id: string;
  creator: LobbyPlayer;
  players: LobbyPlayer[];
};

export type ChatMessage = {
  id: string;
  playerName: string;
  message: string;
};

export type LobbyState = {
  onlinePlayers: LobbyPlayer[];
  gamesBeingCreated: GameBeingCreated[];
  globalChat: ChatMessage[];
};
