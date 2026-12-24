import type { Victory } from "@/shared-types/game/player-game-view";

// Follows "won by".
export const victoryDescriptions: Record<Victory["kind"], string> = {
  wealth: "a Wealth Victory",
  sinister: "a Sinister Victory",
  domination: "a Domination Victory",
  default: "being the last manager standing",
};
