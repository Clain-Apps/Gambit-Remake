import type { Employee, LongJob } from "@/shared-types/game/employee";
import type { AbilityName } from "@/shared-types/game/order";
import type { GameState, Manager } from "../game-state";

export type EmployeeOnJob = { manager: Manager; employee: Employee; job: LongJob };

// Everybody, whoever they work for, who is busy with this for some weeks.
export function listEmployeesOnJob(
  { managers }: GameState,
  abilityName: AbilityName,
): EmployeeOnJob[] {
  return managers.flatMap((manager) =>
    manager.employees.flatMap((employee) =>
      employee.job?.order.abilityName === abilityName
        ? [{ manager, employee, job: employee.job }]
        : [],
    ),
  );
}
