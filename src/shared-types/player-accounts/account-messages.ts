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

// What a player gets back by signing in with their passkey.
export type RestoredProfile = { name: string; manager?: ManagerPortrait };

// Each is answered with null, or false, when it could not be done.
export type MessagesToAccounts = {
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
    onAnswer: (profile: RestoredProfile | null) => void,
  ) => void;
};

export type MessagesFromAccounts = {
  profileStatusUpdated: (profileStatus: ProfileStatus) => void;
};
