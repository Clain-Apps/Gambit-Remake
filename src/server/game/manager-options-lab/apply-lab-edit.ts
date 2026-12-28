import { chooseBodyForStats } from "@/shared-game-rules/fighter-physique";
import type { Employee, Profession, Professional } from "@/shared-types/game/employee";
import type { Crime } from "@/shared-types/game/manager-office";
import type {
  LabEdit,
  LabFighterNumber,
  LabManagerNumber,
} from "@/shared-types/manager-options-lab/lab-messages";
import { pickOne } from "../chance";
import { dealProfessionalPortrait } from "../deal-portraits";
import { hearOfFighter, readAllFighterFacts } from "../fighter-knowledge";
import { findFighter, findManager, listFightersOfManager } from "../find-in-game";
import { gameSettings } from "../game-settings";
import { createFreshCondition } from "../game-setup/create-fighter";
import { names } from "../game-setup/names";
import type { Fighter, GameState, Manager } from "../game-state";
import { identifyFighter, identifyProfessional } from "../identify-people";
import { decideFighterTerms, decideProfessionalTerms } from "../week-loop/find-job-seekers";

// Changes the game as the lab asks. Anybody it names who is not there is left alone.
export function applyLabEdit(
  gameState: GameState,
  controlledManagerId: string,
  edit: LabEdit,
): void {
  switch (edit.kind) {
    case "set-week":
      moveToWeek(edit.weekNumber);
      return;
    case "set-manager": {
      const manager = findManager(gameState, edit.managerId);
      if (manager !== undefined) setManagerNumber(manager, edit.field, edit.value);
      return;
    }
    case "set-given-up": {
      const manager = findManager(gameState, edit.managerId);
      // Somebody has to be left to look at.
      if (manager !== undefined && manager.id !== controlledManagerId) {
        manager.hasGivenUp = edit.hasGivenUp;
      }
      return;
    }
    case "set-fighter": {
      const fighter = findFighter(gameState, edit.fighterId);
      if (fighter !== undefined) setFighterNumber(fighter, edit.field, edit.value);
      return;
    }
    case "set-fighter-dead": {
      const fighter = findFighter(gameState, edit.fighterId);
      if (fighter === undefined) return;
      fighter.isDead = edit.isDead;
      if (edit.isDead) giveFighter(fighter, null);
      return;
    }
    case "set-fighter-manager": {
      const fighter = findFighter(gameState, edit.fighterId);
      if (fighter !== undefined && !fighter.isDead) giveFighter(fighter, edit.managerId);
      return;
    }
    case "set-fighting":
      setFighting(edit.fighterId, edit.isFighting);
      return;
    case "add-employee":
      findManager(gameState, edit.managerId)?.employees.push(
        hireNewProfessional(edit.profession, edit.skill),
      );
      return;
    case "remove-employee": {
      const manager = findManager(gameState, edit.managerId);
      if (manager === undefined) return;
      manager.employees = manager.employees.filter(({ id }) => id !== edit.employeeId);
      gameState.orders = gameState.orders.filter(
        ({ performerId }) => performerId !== edit.employeeId,
      );
      return;
    }
    case "set-employee": {
      const employee = findManager(gameState, edit.managerId)?.employees.find(
        ({ id }) => id === edit.employeeId,
      );
      if (employee === undefined) return;
      if (edit.field === "skill") employee.skill = edit.value;
      else if (edit.field === "weeklyPay") employee.contract.weeklyPay = edit.value;
      else employee.contract.weeksRemaining = edit.value;
      return;
    }
    case "add-job-seeker":
      addJobSeeker(edit.profession, edit.skill);
      return;
    case "remove-job-seeker":
      gameState.jobSeekers = gameState.jobSeekers.filter(({ id }) => id !== edit.jobSeekerId);
      return;
    case "add-lawsuit":
      addLawsuit(edit.prosecutorId, edit.accusedId, edit.weeksUntilTrial);
      return;
    case "remove-lawsuit":
      gameState.lawsuits = gameState.lawsuits.filter(({ id }) => id !== edit.lawsuitId);
      return;
    case "add-evidence":
      addEvidence(edit.holderId, edit.accusedId, edit.crime);
      return;
    case "learn-everything":
      learnEverything();
      return;
  }

  // Everything dated moves along, so that whatever was due in two weeks still is.
  function moveToWeek(weekNumber: number): void {
    const weeksMoved = weekNumber - gameState.weekNumber;
    gameState.weekNumber = weekNumber;
    for (const fight of gameState.upcomingFights) fight.weekNumber += weeksMoved;
    for (const lawsuit of gameState.lawsuits) lawsuit.trialWeek += weeksMoved;
    for (const attempt of gameState.announcedVictoryAttempts) attempt.decisionWeek += weeksMoved;
    for (const fighter of gameState.fighters) {
      fighter.injuredUntilWeek += weeksMoved;
      fighter.publicityFadesAfterWeek += weeksMoved;
    }
    for (const { job } of gameState.managers.flatMap(({ employees }) => employees)) {
      if (job !== null) job.lastWeek += weeksMoved;
    }
  }

  function giveFighter(fighter: Fighter, managerId: string | null): void {
    const manager = findManager(gameState, managerId);
    fighter.managerId = manager?.id ?? null;
    fighter.requestedContract = null;
    fighter.contract =
      manager === undefined
        ? null
        : { weeklyPay: decideFighterTerms(fighter).weeklyPay, weeksRemaining: 6 };
    if (manager === undefined) return;
    hearOfFighter(manager, fighter.id);
    gameState.jobSeekers = gameState.jobSeekers.filter(({ id }) => id !== fighter.id);
  }

  function setFighterNumber(fighter: Fighter, field: LabFighterNumber, value: number): void {
    if (field === "weeksInjured") {
      fighter.injuredUntilWeek = gameState.weekNumber + value - 1;
      fighter.condition = createFreshCondition(value > 0);
      return;
    }
    if (field === "contractWeeks") {
      if (fighter.contract !== null) fighter.contract.weeksRemaining = value;
      return;
    }
    fighter[field] = value;
    if (field === "publicity") fighter.publicityFadesAfterWeek = gameState.weekNumber + 1;
    // A changed body shows.
    if (field === "strength" || field === "fitness") {
      fighter.portrait = { ...fighter.portrait, body: chooseBodyForStats(fighter) };
    }
  }

  function setFighting(fighterId: string, isFighting: boolean): void {
    const fighter = findFighter(gameState, fighterId);
    if (fighter === undefined) return;
    gameState.weekFighters = gameState.weekFighters.filter((other) => other !== fighter);
    if (isFighting && !fighter.isDead) {
      gameState.weekFighters.push(fighter);
      for (const manager of gameState.managers) hearOfFighter(manager, fighter.id);
      return;
    }
    for (const manager of gameState.managers) {
      if (manager.bet?.fighterId === fighterId) manager.bet = null;
    }
  }

  function createNewProfessional(profession: Profession, skill: number): Professional {
    const usedNames = new Set(
      [
        ...gameState.fighters,
        ...gameState.professionals,
        ...gameState.jobSeekers,
        ...gameState.managers.flatMap(({ employees }) => employees),
      ].map(({ name }) => name),
    );
    const professional: Professional = {
      id: crypto.randomUUID(),
      name: pickOne(names.filter((name) => !usedNames.has(name))) ?? "Somebody",
      portrait: null,
      profession,
      skill,
    };
    dealProfessionalPortrait(gameState, professional);
    return professional;
  }

  function hireNewProfessional(profession: Profession, skill: number): Employee {
    const professional = createNewProfessional(profession, skill);
    const { weeklyPay, numberOfWeeks } = decideProfessionalTerms(professional);
    return {
      ...identifyProfessional(professional),
      contract: { weeklyPay, weeksRemaining: numberOfWeeks },
      actionPoints: 1,
      job: null,
    };
  }

  function addJobSeeker(profession: Profession | "Fighter", skill: number): void {
    if (profession === "Fighter") {
      const fighter = pickOne(
        gameState.fighters.filter(
          ({ id, isDead, managerId }) =>
            !isDead && managerId === null && !gameState.jobSeekers.some((other) => other.id === id),
        ),
      );
      if (fighter === undefined) return;
      gameState.jobSeekers.push({
        kind: "fighter",
        ...identifyFighter(fighter),
        requestedContract: decideFighterTerms(fighter),
      });
      for (const manager of gameState.managers) hearOfFighter(manager, fighter.id);
      return;
    }
    const professional = createNewProfessional(profession, skill);
    gameState.jobSeekers.push({
      kind: "professional",
      ...professional,
      requestedContract: decideProfessionalTerms(professional),
    });
  }

  function addLawsuit(prosecutorId: string, accusedId: string, weeksUntilTrial: number): void {
    const accused = findManager(gameState, accusedId);
    const prosecutor = findManager(gameState, prosecutorId);
    if (accused === undefined || prosecutor === undefined || accused === prosecutor) return;
    gameState.lawsuits.push({
      id: crypto.randomUUID(),
      prosecutorId,
      accusedId,
      trialWeek: gameState.weekNumber + weeksUntilTrial,
      evidence: [createEvidence(accused, "assault-fighter")],
    });
  }

  function addEvidence(holderId: string, accusedId: string, crime: Crime): void {
    const holder = findManager(gameState, holderId);
    const accused = findManager(gameState, accusedId);
    if (holder === undefined || accused === undefined || holder === accused) return;
    holder.evidence.push(createEvidence(accused, crime));
  }

  function createEvidence(accused: Manager, crime: Crime) {
    return {
      id: crypto.randomUUID(),
      accusedId: accused.id,
      accusedName: accused.name,
      crime,
      weekNumber: gameState.weekNumber,
      description: `Made in the lab: proof against ${accused.name}.`,
    };
  }

  function learnEverything(): void {
    const learner = findManager(gameState, controlledManagerId);
    if (learner === undefined) return;
    for (const fighter of gameState.fighters) {
      learner.fighterFacts.set(fighter.id, readAllFighterFacts(gameState, fighter));
    }
    const observedInWeek = gameState.weekNumber;
    for (const rival of gameState.managers) {
      if (rival === learner) continue;
      learner.rivalFacts.set(rival.id, {
        money: { value: rival.money, observedInWeek },
        debt: { value: rival.loan?.debt ?? 0, observedInWeek },
        employees: { value: rival.employees.map(identifyProfessional), observedInWeek },
        fighters: {
          value: listFightersOfManager(gameState, rival.id).map(identifyFighter),
          observedInWeek,
        },
      });
    }
  }

  function setManagerNumber(manager: Manager, field: LabManagerNumber, value: number): void {
    if (field === "money" || field === "actionPoints") {
      manager[field] = value;
      return;
    }
    if (field === "weeksInJail") {
      manager.isInJail = value > 0;
      manager.furtherWeeksInJail = Math.max(0, value - 1);
      manager.actionPoints = value > 0 ? 0 : gameSettings.managerActionPoints;
      return;
    }
    const loan = manager.loan ?? { debt: 0, paidBackThisWeek: 0, isNew: false, weeksOverdue: 0 };
    if (field === "loanDebt") loan.debt = value;
    else loan.weeksOverdue = value;
    manager.loan = loan.debt > 0 ? loan : null;
  }
}
