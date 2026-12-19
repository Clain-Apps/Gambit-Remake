import type { Fighter } from "@/shared-types/game/fighter";

export function createFighter(name: string): Fighter {
  return { id: crypto.randomUUID(), name };
}
