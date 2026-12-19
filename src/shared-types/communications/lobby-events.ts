import type { LobbyState } from "./lobby-state";

export type LobbyHandshake = {
  playerId: string;
  playerName: string;
};

export type LobbyClientEvents = {
  createGame: () => void;
  joinGame: (gameId: string) => void;
  leaveGame: () => void;
  startGame: () => void;
  sendGlobalChatMessage: (message: string) => void;
};

export type LobbyServerEvents = {
  lobbyStateUpdated: (lobbyState: LobbyState) => void;
};
