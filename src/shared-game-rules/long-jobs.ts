import type { Employee, Profession } from "@/shared-types/game/employee";
import type { AbilityName } from "@/shared-types/game/order";
import { abilityDefinitions } from "./ability-definitions";
import { weeksUntilTrial } from "./ability-outcomes";

// Abilities that take more than one week. Whoever is sent does nothing else until it is over, and
// stays under contract for it: the weeks they would have been gone are added to the price.

// The first week included.
export const stakeoutWeeks = 3;
// At most: it can be over sooner.
export const murderWeeks = 3;
// At most: it is a week less without much competition.
export const drugSaleWeeks = 3;
// This many dealers selling at the same time, whoever they work for, is much competition.
export const competingDealerCount = 3;

const weeksOfWork: Partial<Record<AbilityName, number>> = {
  "do-surveillance": stakeoutWeeks,
  "murder-fighter": murderWeeks,
  "prosecute-manager": weeksUntilTrial + 1,
  "sell-drugs": drugSaleWeeks,
};

// Everybody hears about an attempt to win this many weeks before it is decided.
export const weeksUntilVictoryIsDecided = 3;

// They decide the attempt, so all of them stay until then.
const staffKeptForVictory: Partial<Record<AbilityName, Profession[]>> = {
  "wealth-victory": ["Lawyer"],
  "sinister-victory": ["Hitman", "Thug"],
};

// Undefined for an ability that is over within the week.
export function findLastWeekOfWork(
  abilityName: AbilityName,
  weekNumber: number,
): number | undefined {
  const numberOfWeeks = weeksOfWork[abilityName];
  return numberOfWeeks === undefined ? undefined : weekNumber + numberOfWeeks - 1;
}

// The number of dealers counts everybody who is selling that week.
export function findDrugSaleReturnWeek(lastWeek: number, numberOfDealers: number): number {
  return numberOfDealers >= competingDealerCount ? lastWeek : lastWeek - 1;
}

// Whether the job can be over before its last week.
export function canEndEarly(abilityName: AbilityName): boolean {
  return abilityName === "murder-fighter" || abilityName === "sell-drugs";
}

// In a few words, for a line with the price.
export function describeDuration(abilityName: AbilityName): string | null {
  if (abilityName.endsWith("-victory")) return `Decided in ${weeksUntilVictoryIsDecided} weeks`;
  if (abilityName === "prosecute-manager") return `Trial in ${weeksUntilTrial} weeks`;
  const numberOfWeeks = weeksOfWork[abilityName];
  if (numberOfWeeks === undefined) return null;
  if (abilityName === "sell-drugs") return `${numberOfWeeks - 1} or ${numberOfWeeks} weeks`;
  return abilityName === "murder-fighter"
    ? `Up to ${numberOfWeeks} weeks`
    : `${numberOfWeeks} weeks`;
}

export type ContractExtension = {
  employeeId: string;
  name: string;
  furtherWeeks: number;
  cost: number;
};

// Who has to stay longer than their contract says. Without a performer, only what the ability itself
// asks for.
export function listContractExtensions(
  employees: readonly Employee[],
  abilityName: AbilityName,
  performerId: string | null,
): ContractExtension[] {
  const keptProfessions = staffKeptForVictory[abilityName];
  const keptEmployees = employees.filter(({ id, profession }) =>
    keptProfessions === undefined ? id === performerId : keptProfessions.includes(profession),
  );
  const weeksNeededAfterThisOne =
    keptProfessions === undefined
      ? (weeksOfWork[abilityName] ?? 1) - 1
      : weeksUntilVictoryIsDecided;

  return keptEmployees.flatMap(({ id, name, contract }) => {
    const furtherWeeks = weeksNeededAfterThisOne - contract.weeksRemaining;
    if (furtherWeeks <= 0) return [];
    return [{ employeeId: id, name, furtherWeeks, cost: furtherWeeks * contract.weeklyPay }];
  });
}

export function calculatePrice(
  employees: readonly Employee[],
  abilityName: AbilityName,
  performerId: string | null,
): number {
  return listContractExtensions(employees, abilityName, performerId).reduce(
    (price, { cost }) => price + cost,
    abilityDefinitions[abilityName].moneyCost,
  );
}
