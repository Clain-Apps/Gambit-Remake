// The original game's: fights grow as the weeks go by. Each size starts in its week.
const ordinaryFights = [
  { firstWeek: 1, fighterCount: 2 },
  { firstWeek: 6, fighterCount: 3 },
  { firstWeek: 11, fighterCount: 4 },
];

// Every so often, a fight between eight. It is announced in the news the week before.
export const battleRoyaleRules = {
  fighterCount: 8,
  // The first week whose news can announce one.
  firstWeekToAnnounce: 16,
  percentageEachWeek: 20,
};

export function countFightersInWeek(weekNumber: number): number {
  return ordinaryFights.findLast(({ firstWeek }) => firstWeek <= weekNumber)?.fighterCount ?? 2;
}

// Anything larger than the largest ordinary fight.
export function isBattleRoyale(fighterCount: number): boolean {
  return fighterCount > ordinaryFights[ordinaryFights.length - 1].fighterCount;
}
