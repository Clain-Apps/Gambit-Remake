import type { Employee, JobSeeker } from "@/shared-types/game/employee";
import type { FighterRecord } from "@/shared-types/game/fighter";
import type { RivalRecord } from "@/shared-types/game/manager-office";
import type { AbilityName } from "@/shared-types/game/order";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { abilityDefinitions, type TargetKind } from "./ability-definitions";

export type Performer = {
  id: string;
  name: string;
  isManager: boolean;
  role: string;
  // Null for the manager, who has no skill level.
  skill: number | null;
  timeRemaining: number;
  timeCapacity: number;
};

// Everyone on your side who has this ability, whether or not they have time left.
export function listPerformers(gameView: PlayerGameView, abilityName: AbilityName): Performer[] {
  const { canManagerPerform, professions } = abilityDefinitions[abilityName];
  const staff = gameView.office.employees
    .filter((employee) => professions.includes(employee.profession))
    .map(describeEmployeeAsPerformer);
  return canManagerPerform ? [describeManagerAsPerformer(gameView), ...staff] : staff;
}

export function findPerformer(
  gameView: PlayerGameView,
  performerId: string,
): Performer | undefined {
  if (performerId === gameView.playerId) return describeManagerAsPerformer(gameView);
  const employee = gameView.office.employees.find(({ id }) => id === performerId);
  return employee && describeEmployeeAsPerformer(employee);
}

function describeManagerAsPerformer({ playerId, players, office }: PlayerGameView): Performer {
  return {
    id: playerId,
    name: players.find(({ id }) => id === playerId)?.name ?? "You",
    isManager: true,
    role: "You",
    skill: null,
    timeRemaining: office.personalTime.remaining,
    timeCapacity: office.personalTime.capacity,
  };
}

function describeEmployeeAsPerformer(employee: Employee): Performer {
  return {
    id: employee.id,
    name: employee.name,
    isManager: false,
    role: employee.profession,
    skill: employee.skill,
    timeRemaining: employee.actionPoints,
    timeCapacity: 1,
  };
}

export type Target =
  | { kind: "fighter"; id: string; name: string; fighter: FighterRecord }
  | { kind: "rival"; id: string; name: string; rival: RivalRecord }
  | { kind: "job-seeker"; id: string; name: string; jobSeeker: JobSeeker };

// A fighter looking for work is found as a fighter, so they keep one identity everywhere.
export function findTarget(gameView: PlayerGameView, targetId: string): Target | undefined {
  return listEveryone(gameView).find(({ id }) => id === targetId);
}

export function listEveryone({ office }: PlayerGameView): Target[] {
  return [
    ...office.fighters.map((fighter): Target => ({
      kind: "fighter",
      id: fighter.id,
      name: fighter.name,
      fighter,
    })),
    ...office.rivals.map((rival): Target => ({
      kind: "rival",
      id: rival.id,
      name: rival.name,
      rival,
    })),
    ...office.jobSeekers
      .filter(({ kind }) => kind === "professional")
      .map((jobSeeker): Target => ({
        kind: "job-seeker",
        id: jobSeeker.id,
        name: jobSeeker.name,
        jobSeeker,
      })),
  ];
}

// Why this person is the wrong kind of target, or null when they are the right kind.
export function explainWrongKindOfTarget(
  gameView: PlayerGameView,
  targetKind: TargetKind,
  target: Target,
): string | null {
  const { name } = target;

  if (targetKind === "contract-candidate") {
    if (target.kind === "job-seeker") return null;
    if (target.kind === "fighter" && target.fighter.requestedContract !== null) {
      return target.fighter.isDead ? `${name} is dead.` : null;
    }
    return `${name} is not looking for a contract this week.`;
  }

  if (target.kind === "rival") {
    if (targetKind !== "rival" && targetKind !== "fighter-in-fight-or-rival") {
      return `${name} is not a fighter.`;
    }
    return target.rival.hasGivenUp ? `${name} has given up.` : null;
  }

  if (target.kind === "job-seeker" || targetKind === "rival") {
    return `${name} cannot be the target of this.`;
  }

  if (target.fighter.isDead) return `${name} is dead.`;

  const isInFight = gameView.weekFighters.some(({ id }) => id === target.id);
  const mustBeInFight = targetKind.includes("in-fight");
  const mustBeYours = targetKind.startsWith("own-fighter");
  const mustNotBeYours = targetKind.startsWith("other-fighter");

  if (mustBeYours && !target.fighter.isYours) return `${name} is not your fighter.`;
  if (mustNotBeYours && target.fighter.isYours) return `${name} is your own fighter.`;
  if (mustBeInFight && !isInFight) return `${name} is not in this week's fight.`;
  return null;
}
