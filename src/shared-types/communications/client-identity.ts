// What a player's browser tells the server about itself each time it connects.
export type ClientIdentity = {
  // Proves which client this is, so it is never sent to any other client.
  secretKey: string;
  // Missing until the client has set their name.
  playerName?: string;
};

// What a game display says instead. It is nobody, so it has no key and no name.
export type GameDisplayIdentity = {
  isGameDisplay: true;
  // Missing until somebody has chosen a game on it.
  watchedGameId?: string;
};
