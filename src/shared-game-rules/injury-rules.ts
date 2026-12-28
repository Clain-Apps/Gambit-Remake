// A thug's assault, training and a fight can each injure a fighter. It lasts for the week it happens in
// and the two after it. Somebody injured who trains or fights is likelier to be hurt again, which starts
// the two weeks over.
export const injuryRules = {
  furtherWeeksInjured: 2,
  // Of an injury in one fight.
  fightChance: { whenHealthy: 5, whenInjured: 25 },
  // How many times likelier training is to injure somebody who is injured already.
  injuredTrainingMultiplier: 3,
};

export function calculateFightInjuryChance(isInjured: boolean): number {
  const { whenHealthy, whenInjured } = injuryRules.fightChance;
  return isInjured ? whenInjured : whenHealthy;
}
