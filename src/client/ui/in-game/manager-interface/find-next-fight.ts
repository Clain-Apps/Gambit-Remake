import type { PlayerGameView } from "@/shared-types/game/player-game-view";

// The first week they fight, as far as the schedule goes. Everybody can see the schedule.
export function findNextFightWeek(
  { weekNumber, weekFighters, upcomingFights }: PlayerGameView,
  fighterId: string,
): number | null {
  const fight = [{ weekNumber, fighters: weekFighters }, ...upcomingFights].find(({ fighters }) =>
    fighters.some(({ id }) => id === fighterId),
  );
  return fight?.weekNumber ?? null;
}

export function describeFightWeek(week: number, { weekNumber }: PlayerGameView): string {
  if (week === weekNumber) return "This week";
  return week === weekNumber + 1 ? "Next week" : `Week ${week}`;
}
