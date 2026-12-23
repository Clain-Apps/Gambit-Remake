import {
  calculateAttackChance,
  type AttackAbilityName,
} from "@/shared-game-rules/ability-outcomes";
import { happensWithPercentage } from "../chance";
import type { Fighter } from "../game-state";

export type AttackOutcome = "success" | "failure" | "stopped-by-guards";

export function attemptAttack(
  abilityName: AttackAbilityName,
  fighter: Fighter,
  attackerSkill: number,
): AttackOutcome {
  const { totalGuardSkill } = fighter.condition;
  if (happensWithPercentage(calculateAttackChance(abilityName, attackerSkill, totalGuardSkill))) {
    return "success";
  }
  return totalGuardSkill === 0 ? "failure" : "stopped-by-guards";
}
