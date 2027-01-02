import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/browser";
import type { ManagerPortrait } from "../game/portrait";

// Whether this player's profile can be got back on another phone. Unavailable when the server cannot
// keep profiles at the moment, so there is nothing to offer.
export type ProfileStatus = "saved" | "unsaved" | "unavailable";

// Somebody who has played on this device, or who has just signed in on it.
export type PlayerProfile = {
  name: string;
  manager?: ManagerPortrait;
  isCurrent?: boolean;
  unlockToken?: string;
};

// How far they have come, which decides whether the game is explained to them first.
export type PlayerExperience = {
  isIntroduced: boolean;
  gamesFinished: number;
};

// What there is to know about joining devices to this player.
export type LinkNews = {
  // Somebody already known who might be them, on another device.
  suggestedName: string | null;
  // The code of their own question, while it waits for an answer.
  sentCode: string | null;
  // Another device asking to be theirs.
  request: { id: string; code: string; deviceKind: string } | null;
  // Their other device has said yes, and starting again makes the two one.
  isLinked: boolean;
};

// "proved" for this profile's own passkey, and "joined" once the other's has made the two one.
export type ProofOutcome = "proved" | "joined" | "failed";

// A player's own record, as they are shown it.
export type ProfileSummary = {
  name: string;
  firstSeenAt: string;
  gamesFinished: number;
  passkeys: PasskeySummary[];
  devices: DeviceSummary[];
  // One of their passkeys has to be shown before another can be added.
  needsProofToAddPasskey: boolean;
};

export type PasskeySummary = {
  // The first part of its id, to tell two apart.
  shortId: string;
  // What made it, such as "Windows Hello", or a plain description when the model is not known.
  madeBy: string;
  // Where the authenticator is, such as "Built into the device" or "USB".
  reachedBy: string[];
  // Undefined when it was not kept.
  isSynced?: boolean;
  createdAt: string;
  createdOn?: string;
  lastUsedAt?: string;
  lastUsedOn?: string;
};

export type DeviceSummary = {
  // The first part of the fingerprint of the key its browser keeps.
  shortId: string;
  description: string;
  isThisOne: boolean;
  firstUsedAt: string;
  lastUsedAt: string;
};

// Where a passkey is kept, which is what tells a person which of theirs it is.
export type PasskeyHome = "phone" | "computer" | "security-key" | "password-manager" | "unknown";

export type AccountPasskey = {
  id: string;
  name: string;
  home: PasskeyHome;
  // What made it, when the authenticator said.
  madeBy?: string;
  // Copied between their devices by a password manager, rather than kept in one place. Undefined when
  // that was not noted.
  isSynced?: boolean;
  added: string;
  addedFrom?: string;
  lastUsed?: string;
  lastUsedOn?: string;
  here: boolean;
  // The one that lets them in now: the one they touched, or this device's own.
  inUse: boolean;
};

export type AccountDevice = {
  id: string;
  name: string;
  kind: "phone" | "computer" | "unknown";
  lastUsed: string;
  isThisOne: boolean;
};

// Each that takes an answer is given null, or false, when it could not be done.
export type AccountDetails = {
  // The id of their record.
  profileId: string;
  // What the server knows this browser by: a fingerprint of the key it keeps in local storage.
  deviceId: string;
  // They have touched a passkey on this connection, so changes need no other.
  hasShownPasskey: boolean;
  keys: AccountPasskey[];
  // Every browser that may play as them without a passkey.
  devices: AccountDevice[];
  data: { kind: string; label: string; value: string }[];
};
export type MessagesToAccounts = {
  readProfileSummary: (onAnswer: (summary: ProfileSummary | null) => void) => void;
  readAccount: (
    proof: AuthenticationResponseJSON | string | null,
    answer: (details: AccountDetails | null) => void,
  ) => void;
  removeAccountItem: (kind: string, id: string, answer: (removed: boolean) => void) => void;
  // The name they know it by, such as "Work laptop".
  renamePasskey: (id: string, name: string, answer: (isRenamed: boolean) => void) => void;

  startPasskeySetup: (
    onAnswer: (options: PublicKeyCredentialCreationOptionsJSON | null) => void,
  ) => void;
  finishPasskeySetup: (
    response: RegistrationResponseJSON,
    onAnswer: (isSaved: boolean) => void,
  ) => void;
  startPasskeySignIn: (
    onAnswer: (options: PublicKeyCredentialRequestOptionsJSON | null) => void,
  ) => void;
  finishPasskeySignIn: (
    response: AuthenticationResponseJSON,
    onAnswer: (profile: PlayerProfile | null) => void,
  ) => void;
  // For joining two saved profiles of one person: first this one's passkey, then the other's.
  proveProfile: (
    response: AuthenticationResponseJSON,
    onAnswer: (outcome: ProofOutcome) => void,
  ) => void;
  readLinkNews: (onAnswer: (news: LinkNews) => void) => void;
  // Asks the player they might be. Answered with the code to look for on that device.
  askToLink: (onAnswer: (code: string | null) => void) => void;
  answerLinkRequest: (requestId: string, isSame: boolean) => void;
  // They have finished or skipped the introduction.
  finishIntroduction: () => void;
  // Deletes everything kept about them. A saved profile asks for its passkey, started as for signing in,
  // so that whoever borrows the device cannot do it.
  deleteProfile: (
    response: AuthenticationResponseJSON | null,
    onAnswer: (isDeleted: boolean) => void,
  ) => void;
};

export type MessagesFromAccounts = {
  profileStatusUpdated: (profileStatus: ProfileStatus) => void;
  adminStatusUpdated: (isAdmin: boolean) => void;
  experienceUpdated: (experience: PlayerExperience) => void;
  openToNewPlayersUpdated: (isOpenToNewPlayers: boolean) => void;
  deviceProfilesUpdated: (profiles: PlayerProfile[]) => void;
  // The name they gave means somebody else on this device, so they connect again as that player.
  playerSwitched: (playerName: string) => void;
  linkNewsChanged: () => void;
};
