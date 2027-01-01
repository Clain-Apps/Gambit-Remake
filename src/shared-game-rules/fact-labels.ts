import type { FighterFactName, LearnableStatName } from "@/shared-types/game/fighter";
import type { RivalFactName } from "@/shared-types/game/manager-office";

export const fighterFactLabels: Record<FighterFactName, string> = {
  strength: "Strength",
  fitness: "Fitness",
  intelligence: "Intelligence",
  aggression: "Aggression",
  skill: "Skill",
  numberOfFights: "Fights",
  numberOfWins: "Wins",
  managerName: "Manager",
};

export const learnableStatLabels: Record<LearnableStatName, string> = {
  ...fighterFactLabels,
  publicity: "Publicity",
};

export const rivalFactLabels: Record<RivalFactName, string> = {
  money: "Money",
  debt: "Debt",
  employees: "Employees",
  fighters: "Fighters",
  evidence: "Evidence they hold",
  recentActivity: "Recent activity",
};

export const fighterFactCount = Object.keys(fighterFactLabels).length;
export const rivalFactCount = Object.keys(rivalFactLabels).length;
