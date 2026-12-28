import { describeMissingArt } from "../fighter-generations/fighter-sprite";
import type { FighterAtTime } from "./read-fight-at";

// Moments that no generation of fighter has its own picture for yet, so another one stands in.
export function describeMissingMomentArt({ pose, lastHit }: FighterAtTime): string | null {
  if (pose === "stunned") return describeMissingArt("stunned");
  if (pose !== "taking-hit") return null;
  if (lastHit?.isFromBehind) return describeMissingArt("hit from behind");
  return describeMissingArt(lastHit?.kind === "kick" ? "hit by a kick" : undefined);
}
