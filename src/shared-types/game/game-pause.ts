export type DisconnectedPlayer = { id: string; name: string };

export type VotingPlayer = {
  id: string;
  name: string;
  // The disconnected players they want to go on without, by player id.
  votesToDrop: string[];
};

// Why the game stands still, and what those who are left think about it.
export type GamePause = {
  disconnectedPlayers: DisconnectedPlayer[];
  votingPlayers: VotingPlayer[];
};
