// The numbers the guide tells players that have to be measured from the fight simulation.

// What one more point of a stat does to an ordinary fighter (3 in everything, 5 intelligence), as a
// percentage. measured-effects.test.ts checks them against the simulation.
export const effectsOfOnePoint = {
  strength: { damage: 21, stamina: 12, speed: -4 },
  fitness: { speed: 8, stamina: 8, staminaPerRest: 10, energyRegained: 5 },
  aggression: { damage: 5, speed: 6, attackTime: -2 },
};

// Out of 100 fights one on one with an ordinary fighter, everything else being equal. Measured in the
// fight lab: see "Win rates" in docs/Fight Simulation.md.
export const winRates = {
  strength5: 80,
  fitness5: 68,
  intelligence1: 12,
  intelligence10: 61,
  aggression1: 19,
  aggression8: 66,
};

// The same, for an ordinary fighter in this shape. An ordinary fighter in good shape wins half.
export const conditionWinRates = {
  doped: 80,
  injured: 30,
  sick: 16,
  hallucinating: 35,
  exhausted25: 37,
  exhausted50: 21,
  exhausted75: 16,
  exhausted100: 8,
};
