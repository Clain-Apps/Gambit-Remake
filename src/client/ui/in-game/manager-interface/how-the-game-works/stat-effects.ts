// What one more point of a stat does to an ordinary fighter (3 in everything, 5 intelligence), as a
// percentage. The test beside this file checks them against the fight simulation.
export const effectsOfOnePoint = {
  strength: { damage: 21, stamina: 12, speed: -4 },
  fitness: { speed: 8, stamina: 8, staminaPerRest: 10, energyRegained: 5 },
  aggression: { damage: 5, speed: 6, attackTime: -2 },
};

// Out of 100 fights one on one with an ordinary fighter, everything else being equal. Measured in the
// fight lab: see "Win rates" in docs/Fight Simulation.md.
export const winRates = {
  strength5: 76,
  fitness5: 66,
  intelligence1: 9,
  intelligence10: 66,
  aggression1: 17,
  aggression8: 58,
};

// The same, for an ordinary fighter in this shape. An ordinary fighter in good shape wins half.
export const conditionWinRates = {
  doped: 82,
  injured: 11,
  sick: 19,
  hallucinating: 26,
  exhausted25: 43,
  exhausted50: 32,
  exhausted75: 22,
  exhausted100: 12,
};
