import { createHash } from "node:crypto";
import type { ClientIdentity } from "@/shared-types/communications/client-identity";
import { readText } from "./read-text";

const secretKeyMaximumLength = 64;

// A fingerprint of the key a browser keeps. Other players can see it, as a new player's id, but cannot
// work out the key from it, so nobody can connect as someone else.
export function fingerprintBrowserKey(
  handshake: Partial<Record<keyof ClientIdentity, unknown>>,
): string | undefined {
  const secretKey = readText(handshake.secretKey, secretKeyMaximumLength);
  if (secretKey === undefined) return undefined;
  return createHash("sha256").update(secretKey).digest("hex");
}
