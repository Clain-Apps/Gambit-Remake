// How famous a fighter can get, and what for. Each point is worth a lot, so that even one promotion
// pays off. The limit keeps a fighter who is promoted all the time from being in every fight.
export const maximumPublicity = 5;

// A point is lost each time this many weeks go by without a promotion.
export const weeksPerPointLost = 4;

// An unknown fighter has one ticket in the draw for the next fight.
export const ticketsPerPublicity = 2;

export function countBookingTickets(publicity: number): number {
  return 1 + ticketsPerPublicity * publicity;
}

export function countPublicityGained(publicity: number, promoterSkill: number): number {
  return Math.max(0, Math.min(maximumPublicity - publicity, promoterSkill));
}

export const fightBonusRules = { percentagePerPublicity: 5, maximumPercentage: 50 };

// How much more everything about a fight pays, in percent, from the publicity of everybody in it. It
// is the same whoever wins, so promoting a fighter can also make a rival rich.
export function calculateFightBonus(fighters: { publicity: number }[]): number {
  const totalPublicity = fighters.reduce((total, { publicity }) => total + publicity, 0);
  const { percentagePerPublicity, maximumPercentage } = fightBonusRules;
  return Math.min(maximumPercentage, totalPublicity * percentagePerPublicity);
}
