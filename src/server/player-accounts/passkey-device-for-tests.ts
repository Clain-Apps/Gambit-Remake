import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from "@simplewebauthn/server";

// Stands in for a phone making and using one passkey, as the web's passkey standard lays it out.
export function createPasskeyDeviceForTests(site: { origin: string; domain: string }) {
  const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const credentialId = randomBytes(16);
  const id = credentialId.toString("base64url");

  function createClientData(type: string, challenge: string): Buffer {
    return Buffer.from(JSON.stringify({ type, challenge, origin: site.origin }));
  }

  function createAuthenticatorData(flags: number, ...rest: Buffer[]): Buffer {
    const domainHash = createHash("sha256").update(site.domain).digest();
    return Buffer.concat([domainHash, Buffer.from([flags, 0, 0, 0, 0]), ...rest]);
  }

  function register(challenge: string): RegistrationResponseJSON {
    const { x, y } = publicKey.export({ format: "jwk" });
    // The public key as a CBOR map: an elliptic curve key, ES256, P-256, then its two coordinates.
    const encodedKey = Buffer.concat([
      Buffer.from("a5010203262001215820", "hex"),
      Buffer.from(x!, "base64url"),
      Buffer.from("225820", "hex"),
      Buffer.from(y!, "base64url"),
    ]);
    // Flags: present, verified, and a credential follows.
    const authenticatorData = createAuthenticatorData(
      0x45,
      Buffer.alloc(16),
      Buffer.from([0, credentialId.length]),
      credentialId,
      encodedKey,
    );
    // A CBOR map of fmt "none", an empty statement, and the authenticator data.
    const attestation = Buffer.concat([
      Buffer.from("a363666d74646e6f6e656761747453746d74a068617574684461746158", "hex"),
      Buffer.from([authenticatorData.length]),
      authenticatorData,
    ]);
    return {
      id,
      rawId: id,
      type: "public-key",
      clientExtensionResults: {},
      response: {
        clientDataJSON: createClientData("webauthn.create", challenge).toString("base64url"),
        attestationObject: attestation.toString("base64url"),
        transports: ["internal"],
      },
    };
  }

  function signIn(challenge: string): AuthenticationResponseJSON {
    const clientData = createClientData("webauthn.get", challenge);
    const authenticatorData = createAuthenticatorData(0x05);
    const signed = Buffer.concat([
      authenticatorData,
      createHash("sha256").update(clientData).digest(),
    ]);
    return {
      id,
      rawId: id,
      type: "public-key",
      clientExtensionResults: {},
      response: {
        clientDataJSON: clientData.toString("base64url"),
        authenticatorData: authenticatorData.toString("base64url"),
        signature: sign("sha256", signed, privateKey).toString("base64url"),
      },
    };
  }

  return { register, signIn };
}
