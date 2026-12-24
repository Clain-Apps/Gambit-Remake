import type { ManagerIdentity } from "@/shared-types/game/win-conditions";

// A copy of only who a manager is, without their secrets.
export function identifyManager({ id, name, portrait }: ManagerIdentity): ManagerIdentity {
  return { id, name, portrait };
}
