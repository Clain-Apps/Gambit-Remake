// A thug's assault, training and a kick in a fight can each injure a fighter. It lasts for the week it
// happens in and the two after it. Somebody injured who trains or is kicked is likelier to be hurt again,
// which starts the two weeks over. The odds for a kick are with the fight, in land-strikes.ts.
export const injuryRules = {
  furtherWeeksInjured: 2,
  // How many times likelier training is to injure somebody who is injured already.
  injuredTrainingMultiplier: 3,
};
