import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { checkPasskeySignIn, type Site } from "./passkeys";
import type { PasskeyUse, PlayerRecords } from "./player-records";

// The player whose passkey signed the challenge, or undefined when the response proves nothing.
export async function readPasskeyOwner(
  playerRecords: PlayerRecords,
  site: Site,
  challenge: string,
  response: AuthenticationResponseJSON,
  usedFrom: Pick<PasskeyUse, "deviceFingerprint" | "device">,
): Promise<string | undefined> {
  const passkey = await playerRecords.findPasskey(String(response?.id));
  if (passkey === undefined) return undefined;
  const use = await checkPasskeySignIn(site, challenge, passkey, response);
  if (use === undefined) return undefined;
  await playerRecords.recordPasskeyUse(passkey.credentialId, {
    ...use,
    ...usedFrom,
    localDevice:
      response.authenticatorAttachment === "platform" ? usedFrom.deviceFingerprint : undefined,
  });
  return passkey.playerId;
}
