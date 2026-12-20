import type { PersonReference } from "@/shared-types/game/activity";
import type { AbilityName } from "@/shared-types/game/order";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";

// A view that opens over this week's fight.
export type OfficePage =
  | { name: "schedule" }
  | { name: "my-actions" }
  | { name: "activity" }
  | { name: "contacts" }
  | { name: "job-seekers" }
  | { name: "my-team" }
  | { name: "intel" }
  | { name: "evidence" }
  | { name: "loan-shark" }
  | { name: "how-to-win" }
  | { name: "fighter"; fighterId: string }
  | { name: "rival"; rivalId: string }
  | { name: "professional"; professionalId: string }
  | { name: "order"; abilityName: AbilityName; performerId?: string; targetId?: string };

// The one record for a person, however they were reached. Undefined when there is none to open, such
// as a professional who has left.
export function findPageForPerson(
  { playerId, office }: PlayerGameView,
  { kind, id }: Pick<PersonReference, "kind" | "id">,
): OfficePage | undefined {
  if (kind === "fighter") {
    const isKnown = office.fighters.some((fighter) => fighter.id === id);
    return isKnown ? { name: "fighter", fighterId: id } : undefined;
  }
  if (kind === "manager") {
    return id === playerId ? { name: "my-actions" } : { name: "rival", rivalId: id };
  }
  const isReachable = [...office.employees, ...office.jobSeekers].some(
    (professional) => professional.id === id,
  );
  return isReachable ? { name: "professional", professionalId: id } : undefined;
}
