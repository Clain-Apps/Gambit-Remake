// The original game's: fights grow as the weeks go by. Each size starts in its week.
const ordinaryFights = [
  { firstWeek: 1, fighterCount: 2 },
  { firstWeek: 6, fighterCount: 3 },
  { firstWeek: 11, fighterCount: 4 },
];

// Everybody can see who fights in this many of the coming weeks.
export const weeksScheduledAhead = 4;

// Nobody fights again until this many weeks have gone by without them.
export const weeksOfRestAfterFight = 2;

// Every so often, a fight between eight. The news reminds everybody the week before.
export const battleRoyaleRules = {
  fighterCount: 8,
  // The first week that can have one.
  firstWeek: 17,
  percentageEachWeek: 20,
};

export function countFightersInWeek(weekNumber: number): number {
  return ordinaryFights.findLast(({ firstWeek }) => firstWeek <= weekNumber)?.fighterCount ?? 2;
}

// Anything larger than the largest ordinary fight.
export function isBattleRoyale(fighterCount: number): boolean {
  return fighterCount > ordinaryFights[ordinaryFights.length - 1].fighterCount;
}
