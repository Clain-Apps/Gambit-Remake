import type { DeviceSummary, PasskeySummary } from "../player-accounts/account-messages";

// One connected page, as the server holds it now.
export type Connection = {
  connectedAt: string;
  device: string;
  deviceShortId: string;
  ipAddress: string;
  isInGame: boolean;
};

export type LabPlayer = {
  playerId: string;
  // Missing for somebody who has not given one.
  name?: string;
  // Missing when they are not connected.
  connection?: Connection;
  // Missing when nothing has been written down about them, or there is no database.
  record?: {
    firstSeenAt: string;
    lastSeenAt: string;
    isIntroduced: boolean;
    gamesFinished: number;
    gamesWon: number;
    passkeys: PasskeySummary[];
    devices: (Omit<DeviceSummary, "isThisOne"> & { ipAddress?: string; language?: string })[];
  };
};

export type MergeClue = { points: number; meaning: string };

// How the server decides which records might be one person.
export type MergeRules = {
  clues: MergeClue[];
  flagAt: number;
  lookAt: number;
  conditions: string[];
};

export type MergeCandidate = {
  playerIds: [string, string];
  names: [string, string];
  score: number;
  // Likely enough to be joined.
  isFlagged: boolean;
  clues: MergeClue[];
  nextStep: string;
};

export type ConnectionsReport = {
  hasDatabase: boolean;
  // The connected first.
  players: LabPlayer[];
  mergeCandidates: MergeCandidate[];
  mergeRules: MergeRules;
};

// "locked" for a missing or wrong password, and "closed" where no password has been set up.
export type ConnectionsAnswer =
  { status: "open"; report: ConnectionsReport } | { status: "locked" | "closed" | "failed" };

export type MessagesToConnectionsLab = {
  readPlayerConnections: (password: string, onAnswer: (answer: ConnectionsAnswer) => void) => void;
};
