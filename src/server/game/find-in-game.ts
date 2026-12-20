import type { Professional, Profession } from "@/shared-types/game/employee";
import type { Fighter, GameState, Manager } from "./game-state";

export function findManager(
  { managers }: GameState,
  managerId: string | null,
): Manager | undefined {
  return managers.find(({ id }) => id === managerId);
}

export function findFighter(
  { fighters }: GameState,
  fighterId: string | null,
): Fighter | undefined {
  return fighters.find(({ id }) => id === fighterId);
}

export function listFightersOfManager({ fighters }: GameState, managerId: string): Fighter[] {
  return fighters.filter((fighter) => fighter.managerId === managerId);
}

export function isInThisWeeksFight({ weekFighters }: GameState, fighterId: string): boolean {
  return weekFighters.some(({ id }) => id === fighterId);
}

export function calculateTotalSkill(
  professionals: readonly Professional[],
  wantedProfession: Profession,
): number {
  return professionals
    .filter(({ profession }) => profession === wantedProfession)
    .reduce((total, { skill }) => total + skill, 0);
}
