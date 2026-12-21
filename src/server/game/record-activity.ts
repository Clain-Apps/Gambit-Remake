import type { ActivityEntry, PersonReference } from "@/shared-types/game/activity";
import type { Professional } from "@/shared-types/game/employee";
import type { FighterIdentity } from "@/shared-types/game/fighter";
import type { GameState, Manager } from "./game-state";

type NewActivity = Pick<ActivityEntry, "kind" | "message"> & { people?: PersonReference[] };

// Adds a line to one manager's private record.
export function recordActivity(
  { weekNumber }: GameState,
  manager: Manager,
  { kind, message, people = [] }: NewActivity,
): void {
  manager.activity.push({ id: manager.activity.length + 1, weekNumber, kind, message, people });
}

export function referToFighter({ id, name, portrait }: FighterIdentity): PersonReference {
  return { kind: "fighter", id, name, portrait };
}

export function referToManager({ id, name, portrait }: Manager): PersonReference {
  return { kind: "manager", id, name, portrait };
}

export function referToProfessional({
  id,
  name,
  portrait,
}: Pick<Professional, "id" | "name" | "portrait">): PersonReference {
  return { kind: "professional", id, name, portrait };
}
