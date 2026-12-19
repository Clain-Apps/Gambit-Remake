import type { Fighter } from "@/shared-types/fighter/fighter";

export function createFighter(name: string): Fighter {
  return { id: crypto.randomUUID(), name };
}
