import type { VisitDescription } from "../player-journey/journey-steps";

// What a player's browser tells the server about itself each time it connects.
export type ClientIdentity = {
  // Proves which client this is, so it is never sent to any other client.
  secretKey: string;
  // Made anew each time the page is opened, so that a player has one page at a time.
  pageId: string;
  // Missing until the client has set their name.
  playerName?: string;
  // The manager this browser last had, for a server that has no record of them.
  manager?: string;
  // They typed or picked that name since this tab was opened, so there is no need to ask who they are.
  hasChosenName: boolean;
  // This page was showing their game when it lost its connection, so it goes straight back to it. False
  // when the page has just been opened or refreshed: then they choose to rejoin in the lobby.
  isInGame: boolean;
  // They have not asked for how they play to go unrecorded.
  allowsRecording: boolean;
  visit: VisitDescription;
  // This page has been connected before, so its player has not just arrived.
  isReconnecting: boolean;
  resumeLobby?: boolean;
};

// What a game display says instead. It is nobody, so it has no key and no name.
export type GameDisplayIdentity = {
  isGameDisplay: true;
  // Missing until somebody has chosen a game on it.
  watchedGameId?: string;
  // Missing on a device nobody has played on.
  secretKey?: string;
};

// What the manager options lab says instead. Its game is its own, so it needs no name either.
export type ManagerOptionsLabIdentity = {
  isManagerOptionsLab: true;
};

// What the player connections lab says instead. It is nobody: its password comes with each request.
export type PlayerConnectionsLabIdentity = {
  isPlayerConnectionsLab: true;
};
