import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import type { SavedPasskey } from "./player-records";

// A passkey works only on the web address it was made on, so changing the address loses them all.
export type Site = { origin: string; domain: string };

export function readSite(headers: Partial<Record<string, string | string[]>>): Site | undefined {
  const host = headers.host;
  if (typeof host !== "string" || !URL.canParse(`https://${host}`)) return undefined;
  const domain = new URL(`https://${host}`).hostname;
  const isThisComputer = domain === "localhost" || domain.endsWith(".localhost");
  const protocol = headers["x-forwarded-proto"] ?? (isThisComputer ? "http" : "https");
  return { origin: `${protocol}://${host}`, domain };
}

export function createPasskeySetupOptions(
  site: Site,
  playerId: string,
  playerName: string,
): Promise<PublicKeyCredentialCreationOptionsJSON> {
  return generateRegistrationOptions({
    rpName: "Gambit",
    rpID: site.domain,
    userName: playerName,
    userDisplayName: playerName,
    userID: new TextEncoder().encode(playerId),
    attestationType: "none",
    authenticatorSelection: {
      // The phone's own face or fingerprint check, with nothing to type.
      authenticatorAttachment: "platform",
      residentKey: "required",
      userVerification: "required",
    },
  });
}

// Undefined when the response does not prove anything.
export async function checkNewPasskey(
  site: Site,
  challenge: string,
  playerId: string,
  response: RegistrationResponseJSON,
): Promise<SavedPasskey | undefined> {
  const { verified, registrationInfo } = await verifyRegistrationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: site.origin,
    expectedRPID: site.domain,
  });
  if (!verified) return undefined;
  const { id, publicKey, counter, transports = [] } = registrationInfo.credential;
  return { credentialId: id, playerId, publicKey, counter, transports };
}

export function createPasskeySignInOptions(
  site: Site,
): Promise<PublicKeyCredentialRequestOptionsJSON> {
  // No list of passkeys, because nobody knows yet who this is: the phone offers the ones it has.
  return generateAuthenticationOptions({ rpID: site.domain, userVerification: "required" });
}

// Undefined when the response does not prove they hold the passkey, and otherwise its new counter.
export async function checkPasskeySignIn(
  site: Site,
  challenge: string,
  passkey: SavedPasskey,
  response: AuthenticationResponseJSON,
): Promise<number | undefined> {
  const { verified, authenticationInfo } = await verifyAuthenticationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: site.origin,
    expectedRPID: site.domain,
    credential: { ...passkey, id: passkey.credentialId },
  });
  return verified ? authenticationInfo.newCounter : undefined;
}
