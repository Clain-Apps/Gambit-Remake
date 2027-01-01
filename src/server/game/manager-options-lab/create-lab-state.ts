import type { LabState } from "@/shared-types/manager-options-lab/lab-messages";
import { findManager } from "../find-in-game";
import type { GameState } from "../game-state";

export function createLabState(
  gameState: GameState,
  controlledManagerId: string,
  isInstant: boolean,
): LabState {
  const { weekNumber, weekStage, managers, fighters, jobSeekers, lawsuits, pastFights } = gameState;
  const lastFight = pastFights.at(-1);

  function readName(managerId: string): string {
    return findManager(gameState, managerId)?.name ?? "Nobody";
  }

  return {
    isInstant,
    weekNumber,
    weekStage,
    lastFight:
      lastFight === undefined
        ? null
        : `Week ${lastFight.weekNumber}: ${lastFight.winner ? `${lastFight.winner.name} won` : "a draw"}`,
    managers: managers.map((manager) => ({
      id: manager.id,
      name: manager.name,
      isControlled: manager.id === controlledManagerId,
      money: manager.money,
      actionPoints: manager.actionPoints,
      weeksInJail: manager.isInJail ? manager.furtherWeeksInJail + 1 : 0,
      loanDebt: manager.loan?.debt ?? 0,
      loanWeeksOverdue: manager.loan?.weeksOverdue ?? 0,
      hasGivenUp: manager.hasGivenUp,
      evidenceCount: manager.evidence.length,
      employees: manager.employees.map(({ id, name, profession, skill, contract }) => ({
        id,
        name,
        profession,
        skill,
        contractWeeks: contract.weeksRemaining,
        weeklyPay: contract.weeklyPay,
      })),
    })),
    fighters: fighters.map((fighter) => ({
      id: fighter.id,
      name: fighter.name,
      managerId: fighter.managerId,
      isDead: fighter.isDead,
      isFighting: gameState.weekFighters.includes(fighter),
      strength: fighter.strength,
      fitness: fighter.fitness,
      intelligence: fighter.intelligence,
      aggression: fighter.aggression,
      skill: fighter.skill,
      publicity: fighter.publicity,
      exhaustion: fighter.exhaustion,
      weeksInjured: Math.max(0, fighter.injuredUntilWeek - weekNumber + 1),
      contractWeeks: fighter.contract?.weeksRemaining ?? 0,
    })),
    jobSeekers: jobSeekers.map((jobSeeker) => ({
      id: jobSeeker.id,
      name: jobSeeker.name,
      description:
        jobSeeker.kind === "fighter"
          ? "Fighter"
          : `${jobSeeker.profession}, skill ${jobSeeker.skill}`,
    })),
    lawsuits: lawsuits.map(({ id, prosecutorId, accusedId, trialWeek }) => ({
      id,
      description: `${readName(prosecutorId)} v. ${readName(accusedId)}, trial in week ${trialWeek}`,
    })),
  };
}
