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

// What the developer labs say instead. They are nobody in the game, and only say whose browser it is.
// The key is missing on a device nobody has played on.
export type ManagerOptionsLabIdentity = {
  isManagerOptionsLab: true;
  secretKey?: string;
};

export type PlayerConnectionsLabIdentity = {
  isPlayerConnectionsLab: true;
  secretKey?: string;
};

// What stands in for a lab until the server lets this browser in.
export type LabDoorIdentity = {
  isLabDoor: true;
  secretKey?: string;
};
