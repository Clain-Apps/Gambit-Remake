import { createHash } from "node:crypto";

// A name without capitals, spaces, accents or symbols, so that "Sam", "sam " and "SAM 😀" are one. A
// name with no letters or numbers at all is left as it is.
export function normalizePlayerName(name: string): string {
  const plain = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]/gu, "");
  return plain === "" ? name.trim() : plain;
}

// The id of somebody new on a device that others have played on. The same device and name always give
// the same id, so it is known before anything has been written down.
export function derivePlayerId(deviceFingerprint: string, normalizedName: string): string {
  return createHash("sha256").update(`${deviceFingerprint}:${normalizedName}`).digest("hex");
}
