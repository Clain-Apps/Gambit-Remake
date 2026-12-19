import type { GameState } from "../game/game-state";

export type GameClientEvents = {
  setReady: (isReady: boolean) => void;
  stopGame: () => void;
};

export type GameServerEvents = {
  gameStateUpdated: (gameState: GameState) => void;
};
