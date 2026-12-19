import type { Employee } from "@/shared-types/game/employee";

export function createEmployee(name: string): Employee {
  return { id: crypto.randomUUID(), name };
}
