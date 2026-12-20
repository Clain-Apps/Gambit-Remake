import { happensWithPercentage } from "../chance";
import type { Fighter } from "../game-state";

const chancePerSkill = 5;
const baseChanceWhenGuarded = 15;

export type AttackOutcome = "success" | "failure" | "stopped-by-guards";

// Guards replace the attack's own chance with a low one, and lower it further with their skill.
export function attemptAttack(
  fighter: Fighter,
  attackerSkill: number,
  baseChance: number,
): AttackOutcome {
  const { totalGuardSkill } = fighter.condition;
  if (totalGuardSkill === 0) {
    return happensWithPercentage(baseChance + chancePerSkill * attackerSkill)
      ? "success"
      : "failure";
  }
  const chance = baseChanceWhenGuarded + chancePerSkill * (attackerSkill - totalGuardSkill);
  return happensWithPercentage(chance) ? "success" : "stopped-by-guards";
}
