export type Player = {
  id: string;
  name: string;
};

// Who plays in a game, and who created it.
export type GameRoster = {
  creator: Player;
  players: Player[];
};
