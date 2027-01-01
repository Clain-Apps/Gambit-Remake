import { randomInt } from "node:crypto";

// No letters or numbers that look alike, because a code may be read out.
const characters = "abcdefghjkmnpqrstuvwxyz23456789";
const codeLength = 8;

export function createInviteCode(): string {
  return Array.from({ length: codeLength }, () => characters[randomInt(characters.length)]).join(
    "",
  );
}
