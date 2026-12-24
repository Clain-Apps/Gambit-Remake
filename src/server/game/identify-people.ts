import type { Professional } from "@/shared-types/game/employee";
import type { FighterIdentity } from "@/shared-types/game/fighter";

// Copies of only who somebody is, without the secrets or contracts that came with them.

export function identifyFighter({
  id,
  name,
  portrait,
  physique,
}: FighterIdentity): FighterIdentity {
  return { id, name, portrait, physique };
}

export function identifyProfessional({
  id,
  name,
  portrait,
  profession,
  skill,
}: Professional): Professional {
  return { id, name, portrait, profession, skill };
}
