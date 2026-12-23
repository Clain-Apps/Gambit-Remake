import type { Block } from "@/shared-game-rules/explain-order-block";

// The two sides of an ability: whoever does it, and whoever it is aimed at.
export type ParticipantRole = "source" | "target";

export type ResolvedParticipant = {
  // Undefined while nobody is chosen, or when nobody can be.
  personId?: string;
  // Why this person, or the one chosen before, cannot take part.
  block?: Block;
  // Everybody the player may pick. Empty when there is nothing to choose.
  optionIds: string[];
};

// Decides who fills one side of the card. Only a side with a single option is filled in for the player,
// and somebody who drops out is never quietly replaced.
export function resolveParticipant({
  fixedId,
  chosenId,
  eligibleIds,
  explainBlock,
}: {
  // The person whose own card the ability was opened from.
  fixedId: string | undefined;
  chosenId: string | undefined;
  eligibleIds: string[];
  explainBlock(personId: string): Block | null;
}): ResolvedParticipant {
  if (fixedId !== undefined) {
    return { personId: fixedId, block: explainBlock(fixedId) ?? undefined, optionIds: [] };
  }
  if (chosenId !== undefined) {
    if (!eligibleIds.includes(chosenId)) {
      return { block: explainBlock(chosenId) ?? undefined, optionIds: eligibleIds };
    }
    return { personId: chosenId, optionIds: eligibleIds.length > 1 ? eligibleIds : [] };
  }
  if (eligibleIds.length === 1) return { personId: eligibleIds[0], optionIds: [] };
  return { optionIds: eligibleIds };
}
