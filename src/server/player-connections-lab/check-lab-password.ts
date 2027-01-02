import { createHash, timingSafeEqual } from "node:crypto";

const mostWrongGuessesEachMinute = 10;

export type LabAccess = "open" | "locked" | "closed";

// The lab names people and shows their addresses. Online it needs PLAYER_LAB_PASSWORD, and without one
// it is shut. While developing, with none set, it is open.
export function createLabPasswordCheck(
  password: string | undefined,
  isProduction: boolean,
): (guess: unknown) => LabAccess {
  let wrongGuesses: number[] = [];

  return (guess) => {
    if (!password) return isProduction ? "closed" : "open";
    const aMinuteAgo = Date.now() - 60_000;
    wrongGuesses = wrongGuesses.filter((time) => time > aMinuteAgo);
    // Even the right one waits, so that guessing tells nothing.
    if (wrongGuesses.length >= mostWrongGuessesEachMinute) return "locked";
    if (typeof guess !== "string" || guess === "") return "locked";
    if (timingSafeEqual(hash(guess), hash(password))) return "open";
    wrongGuesses.push(Date.now());
    return "locked";
  };

  function hash(text: string): Buffer {
    return createHash("sha256").update(text).digest();
  }
}
