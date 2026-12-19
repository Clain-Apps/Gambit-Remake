import type { PlayerGameView } from "../game/player-game-view";

export type GameClientEvents = {
  setReady: (isReady: boolean) => void;
  stopGame: () => void;
};

export type GameServerEvents = {
  gameViewUpdated: (gameView: PlayerGameView) => void;
};
