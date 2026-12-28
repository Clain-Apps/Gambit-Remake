import type { Profession } from "@/shared-types/game/employee";
import type { GameMode } from "@/shared-types/game/game-mode";
import type { AbilityName } from "@/shared-types/game/order";

export type GameContents = {
  abilities: readonly AbilityName[] | "all";
  professions: readonly Profession[] | "all";
  hasLoanShark: boolean;
  // Only a Promoter raises it, so without one every fighter would stay at 0.
  hasPublicity: boolean;
  // Only investigating and surveillance find anything out about a rival.
  hasRivalFacts: boolean;
};

// Simple only takes things away: what a manager can do personally, and one hire, the Thug. Whatever is
// left works as it does in Advanced. See docs/Game Modes & Monetisation.md.
export const gameContents: Record<GameMode, GameContents> = {
  advanced: {
    abilities: "all",
    professions: "all",
    hasLoanShark: true,
    hasPublicity: true,
    hasRivalFacts: true,
  },
  simple: {
    abilities: [
      "research-fighter",
      "train-fighter",
      "offer-contract",
      "guard-fighter",
      "assault-fighter",
      "domination-victory",
      "give-up",
    ],
    professions: ["Thug"],
    hasLoanShark: false,
    hasPublicity: false,
    hasRivalFacts: false,
  },
};

export function isAbilityInMode(gameMode: GameMode, abilityName: AbilityName): boolean {
  const { abilities } = gameContents[gameMode];
  return abilities === "all" || abilities.includes(abilityName);
}

export function isProfessionInMode(gameMode: GameMode, profession: Profession): boolean {
  const { professions } = gameContents[gameMode];
  return professions === "all" || professions.includes(profession);
}
