import type { ManagerPortrait } from "./game/portrait";

export type Player = {
  id: string;
  name: string;
  // Who they want to be in the game. Missing until they choose.
  chosenManager?: ManagerPortrait;
};

// Who plays in a game, and who created it.
export type GameRoster = {
  creator: Player;
  players: Player[];
};
