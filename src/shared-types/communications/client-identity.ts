// What a player's browser tells the server about itself each time it connects.
export type ClientIdentity = {
  // Proves which client this is, so it is never sent to any other client.
  secretKey: string;
  // Missing until the client has set their name.
  playerName?: string;
  // This page was showing their game when it lost its connection, so it goes straight back to it. False
  // when the page has just been opened or refreshed: then they choose to rejoin in the lobby.
  isInGame: boolean;
};

// What a game display says instead. It is nobody, so it has no key and no name.
export type GameDisplayIdentity = {
  isGameDisplay: true;
  // Missing until somebody has chosen a game on it.
  watchedGameId?: string;
};

// What the manager options lab says instead. Its game is its own, so it needs no name either.
export type ManagerOptionsLabIdentity = {
  isManagerOptionsLab: true;
};
