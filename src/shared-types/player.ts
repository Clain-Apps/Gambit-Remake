import type { ManagerPortrait } from "./game/portrait";

export type Player = {
  id: string;
  name: string;
  // Who they want to be in the game. Missing until they choose.
  chosenManager?: ManagerPortrait;
  // They are going through the introduction, so whoever hosts their game knows to wait.
  isLearning?: boolean;
};

// Who plays in a game, and who created it.
export type GameRoster = {
  creator: Player;
  players: Player[];
};
