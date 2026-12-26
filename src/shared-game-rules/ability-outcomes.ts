import type { Profession } from "@/shared-types/game/employee";
import type { Crime } from "@/shared-types/game/manager-office";
import type { AbilityName } from "@/shared-types/game/order";

// The public arithmetic of the abilities. The server decides with it, and the ability cards explain
// with it, so a card can never promise something else than what happens.

function limitToPercentage(percentage: number): number {
  return Math.min(100, Math.max(0, percentage));
}

// ---------------------------------------------------------------- Attacks

// Every remaining week is equally likely, so whoever lasts until the final one is attacked then.
export function calculateStrikeChance(weeksLeft: number): number {
  return 100 / weeksLeft;
}

// Each week, for the manager of a fighter who is followed. It is the same for a Private Agent and a
// Hitman, so that being warned never tells which of them it is.
export const noticeFollowerChance = 40;

export type AttackAbilityName = Extract<
  AbilityName,
  "assault-fighter" | "poison-fighter" | "murder-fighter"
>;

export const unguardedAttackChances: Record<AttackAbilityName, number> = {
  "assault-fighter": 60,
  "poison-fighter": 70,
  "murder-fighter": 65,
};
export const guardedAttackChance = 15;
export const attackChancePerSkill = 5;

// Guards replace the attack's own chance with a low one, and lower it further with their skill.
export function calculateAttackChance(
  abilityName: AttackAbilityName,
  attackerSkill: number,
  totalGuardSkill: number,
): number {
  const chance =
    totalGuardSkill === 0
      ? unguardedAttackChances[abilityName] + attackChancePerSkill * attackerSkill
      : guardedAttackChance + attackChancePerSkill * (attackerSkill - totalGuardSkill);
  return limitToPercentage(chance);
}

// What a successful poisoning does. Together they are 100%.
export const poisonEffectChances = { sickness: 60, hallucination: 35, death: 5 };

export const overdoseChances = { ordinary: 2, whenAlreadyDoped: 10 };

// ---------------------------------------------------------------- Crime and court

export const noticeCrimeChances = { base: 40, perSkill: 10 };

export function calculateChanceToNoticeCrime(agentSkill: number): number {
  return limitToPercentage(noticeCrimeChances.base + noticeCrimeChances.perSkill * agentSkill);
}

// A lawsuit goes to trial at the end of the week this many weeks after it was filed.
export const weeksUntilTrial = 3;

export const guiltChances = { base: 50, perLawyerSkill: 15 };

// For each piece of evidence, from the total skill of the lawyers on each side.
export function calculateChanceOfGuilt(
  prosecutorLawyerSkill: number,
  accusedLawyerSkill: number,
): number {
  return limitToPercentage(
    guiltChances.base + guiltChances.perLawyerSkill * (prosecutorLawyerSkill - accusedLawyerSkill),
  );
}

const crimeSeverity: Record<Crime, number> = {
  "dope-fighter": 0.8,
  "assault-fighter": 1,
  "sell-drugs": 1,
  "poison-fighter": 1.2,
  "murder-fighter": 1.5,
};
const baseFineShare = 0.15;
const baseWeeksInJail = 0.4;

// Each guilty verdict after the first counts for less. The fine is a share of the accused's money.
export function calculateSentence(provenCrimes: Crime[]): {
  fineShare: number;
  weeksInJail: number;
} {
  let fineShare = 0;
  let weeksInJail = 0;
  provenCrimes.forEach((crime, earlierVerdicts) => {
    fineShare += (baseFineShare * crimeSeverity[crime]) / (1 + earlierVerdicts);
    weeksInJail += (baseWeeksInJail * crimeSeverity[crime]) / (1 + earlierVerdicts / 2);
  });
  return { fineShare, weeksInJail: Math.round(weeksInJail) };
}

export const professionsLostToJail: Profession[] = ["Drug Dealer", "Hitman", "Thug"];

// ---------------------------------------------------------------- Training, facts and drugs

export const trainingProgressPerGain = 2;

// Null is the manager, who has no skill level.
export function calculateTrainingProgress(trainerSkill: number | null): number {
  return trainerSkill ?? 1;
}

export const fighterFactsLearned = { byManager: 4, byScout: 3, byAgent: 5 };

// Null is the manager. A scout or an agent adds their skill.
export function countFighterFactsLearned(
  researcher: { profession: string; skill: number } | null,
): number {
  if (researcher === null) return fighterFactsLearned.byManager;
  const { byAgent, byScout } = fighterFactsLearned;
  return (researcher.profession === "Private Agent" ? byAgent : byScout) + researcher.skill;
}

export const drugIncome = { base: 251, perSkill: 150, lostPerSeller: 50 };

// The number of sellers counts everybody who sells this week, this dealer included.
export function calculateDrugIncome(dealerSkill: number, numberOfSellers: number): number {
  return (
    drugIncome.base + drugIncome.perSkill * dealerSkill - drugIncome.lostPerSeller * numberOfSellers
  );
}

// ---------------------------------------------------------------- Contract offers

// How likely somebody is to come to you themselves: in the final week of their contract, and in each
// later week.
export const personalOfferChances = { toStay: 50, toReturn: 15 };

// The least a candidate accepts, as a share of what they ask, and how likely each share is. As
// in the original game, both ends are half as likely as the shares between.
export const lowestAcceptableShares = [
  { share: 0.5, percentage: 10 },
  { share: 0.6, percentage: 20 },
  { share: 0.7, percentage: 20 },
  { share: 0.8, percentage: 20 },
  { share: 0.9, percentage: 20 },
  { share: 1, percentage: 10 },
];

export function isOfferTooLow(
  weeklyPay: number,
  requestedWeeklyPay: number,
  lowestAcceptableShare: number,
): boolean {
  return weeklyPay < requestedWeeklyPay * lowestAcceptableShare;
}

// Only whether the offer is high enough to be considered. A rival may still outbid it.
export function weighOffer(
  weeklyPay: number,
  requestedWeeklyPay: number,
): { sharesMet: number; percentage: number } {
  const metShares = lowestAcceptableShares.filter(
    ({ share }) => !isOfferTooLow(weeklyPay, requestedWeeklyPay, share),
  );
  return {
    sharesMet: metShares.length,
    percentage: metShares.reduce((total, { percentage }) => total + percentage, 0),
  };
}
