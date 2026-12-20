import { createHash } from "node:crypto";
import type { ClientIdentity } from "@/shared-types/communications/client-identity";
import { readText } from "./read-text";

const secretKeyMaximumLength = 64;

// The client's public id is a fingerprint of their secret key. Other players can see the id, but
// cannot work out the key from it, so nobody can connect as someone else. The same key always gives
// the same id, so the server recognises a returning client without storing anything.
export function identifyClient(
  handshake: Partial<Record<keyof ClientIdentity, unknown>>,
): string | undefined {
  const secretKey = readText(handshake.secretKey, secretKeyMaximumLength);
  if (secretKey === undefined) return undefined;
  return createHash("sha256").update(secretKey).digest("hex");
}
