import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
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
  isAdmin: boolean;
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

// "locked" until this connection has signed in as an admin.
export type ConnectionsAnswer =
  { status: "open"; report: ConnectionsReport } | { status: "locked" } | { status: "failed" };

// A player who is not an admin is told their own id, which is what would make them one.
export type LabSignInOutcome =
  { status: "admin" } | { status: "not-admin"; playerId: string } | { status: "failed" };

export type MessagesToConnectionsLab = {
  // Answered with null where there are no passkeys to check.
  startLabSignIn: (
    onAnswer: (options: PublicKeyCredentialRequestOptionsJSON | null) => void,
  ) => void;
  finishLabSignIn: (
    response: AuthenticationResponseJSON,
    onAnswer: (outcome: LabSignInOutcome) => void,
  ) => void;
  readPlayerConnections: (onAnswer: (answer: ConnectionsAnswer) => void) => void;
};
