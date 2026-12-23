import type { Chance } from "./seeded-chance";

// One reason for or against an option. Every number that sways a fighter has a name, so that a
// strange decision can be traced to the rule behind it.
export type Consideration = { reason: string; amount: number };

export type Option<Name extends string> = {
  name: Name;
  weight: number;
  considerations: Consideration[];
};

// Pairs of a reason and how much it adds or takes away. An option that adds up to less than nothing
// is never chosen.
export function weighOption<Name extends string>(
  name: Name,
  reasons: [reason: string, amount: number][],
): Option<Name> {
  const considerations = reasons
    .filter(([, amount]) => amount !== 0)
    .map(([reason, amount]) => ({ reason, amount }));
  const total = considerations.reduce((sum, { amount }) => sum + amount, 0);
  return { name, weight: Math.max(0, total), considerations };
}

export type WeightedChoice<Name extends string> = {
  chosen: Name;
  options: (Option<Name> & { probability: number })[];
};

// Picks at random, in proportion to weight. Decisiveness above 1 favours the best option more
// strongly, which is how good judgement makes fewer mistakes without ever being certain.
export function chooseByWeight<Name extends string>(
  options: Option<Name>[],
  decisiveness: number,
  fallback: Name,
  chance: Chance,
): WeightedChoice<Name> {
  const heaviest = Math.max(...options.map(({ weight }) => weight));
  if (options.length === 0 || heaviest <= 0) return { chosen: fallback, options: [] };

  const scores = options.map(({ weight }) => (weight / heaviest) ** decisiveness);
  const total = scores.reduce((sum, score) => sum + score, 0);
  const consideredOptions = options.map((option, index) => ({
    ...option,
    probability: scores[index] / total,
  }));

  let remaining = chance.pickFraction();
  for (const { name, probability } of consideredOptions) {
    remaining -= probability;
    if (remaining < 0) return { chosen: name, options: consideredOptions };
  }
  // Rounding can leave a sliver past the last option. The original game crashed here.
  return { chosen: options[scores.lastIndexOf(1)].name, options: consideredOptions };
}
