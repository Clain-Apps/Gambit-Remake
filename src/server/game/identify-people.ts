import type { Professional } from "@/shared-types/game/employee";
import type { FighterIdentity, RankedFighter } from "@/shared-types/game/fighter";

// Copies of only who somebody is, without the secrets or contracts that came with them.

export function identifyFighter({ id, name, portrait }: FighterIdentity): FighterIdentity {
  return { id, name, portrait };
}

// With how famous they are, which everybody knows.
export function describeRankedFighter(fighter: RankedFighter): RankedFighter {
  return { ...identifyFighter(fighter), publicity: fighter.publicity };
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
