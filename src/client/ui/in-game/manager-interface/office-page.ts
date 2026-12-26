import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { findTarget } from "@/shared-game-rules/find-people";
import type { PersonReference } from "@/shared-types/game/activity";
import type { AbilityName } from "@/shared-types/game/order";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";

// A view that opens over the office.
export type OfficePage =
  | { name: "schedule" }
  | { name: "my-actions" }
  | { name: "phone-history" }
  | { name: "job-seekers" }
  | { name: "staff" }
  | { name: "known-fighters" }
  | { name: "other-managers" }
  | { name: "evidence" }
  | { name: "loan-shark" }
  | { name: "how-to-win" }
  | { name: "how-the-game-works" }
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
  const isReachable = [...office.employees, ...office.jobSeekers, ...office.personalOffers].some(
    (professional) => professional.id === id,
  );
  return isReachable ? { name: "professional", professionalId: id } : undefined;
}

const pageTitles = {
  schedule: "Schedule",
  "my-actions": "My Actions",
  "phone-history": "Phone",
  "job-seekers": "Job Seekers",
  staff: "Staff",
  "known-fighters": "Known Fighters",
  "other-managers": "Other Managers",
  evidence: "Evidence",
  "loan-shark": "Loan Shark",
  "how-to-win": "How to Win",
  "how-the-game-works": "How the Game Works",
} as const;

// What the way back to a page is called.
export function readPageTitle(gameView: PlayerGameView, page: OfficePage): string {
  switch (page.name) {
    case "fighter":
      return findTarget(gameView, page.fighterId)?.name ?? "Fighter";
    case "rival":
      return findTarget(gameView, page.rivalId)?.name ?? "Manager";
    case "professional": {
      const { employees, jobSeekers, personalOffers } = gameView.office;
      return (
        [...employees, ...jobSeekers, ...personalOffers].find(
          ({ id }) => id === page.professionalId,
        )?.name ?? "Staff"
      );
    }
    case "order":
      return abilityDefinitions[page.abilityName].label;
    default:
      return pageTitles[page.name];
  }
}
