import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { calculateStrikeChance, noticeFollowerChance } from "@/shared-game-rules/ability-outcomes";
import { happensWithPercentage } from "../chance";
import { findFighter, findManager } from "../find-in-game";
import type { GameState } from "../game-state";
import { recordActivity, referToFighter } from "../record-activity";
import { watchTarget } from "./do-surveillance";
import { listEmployeesOnJob, type EmployeeOnJob } from "./list-employees-on-job";
import { murderFighter } from "./murder-fighter";

// This week's part of every stakeout and murder, the first week included. Everybody is
// being watched before anybody strikes, so that no crime is missed.
export function carryOnFollowing(gameState: GameState): void {
  for (const onJob of listEmployeesOnJob(gameState, "do-surveillance")) {
    if (callOffPointlessJob(gameState, onJob)) continue;
    watchTarget(gameState, onJob.manager, onJob.employee, onJob.job.order.targetId);
    warnFollowedFightersManager(gameState, onJob);
  }

  for (const onJob of listEmployeesOnJob(gameState, "murder-fighter")) {
    if (callOffPointlessJob(gameState, onJob)) continue;
    const { manager, employee, job } = onJob;
    const weeksLeft = job.lastWeek - gameState.weekNumber + 1;
    if (happensWithPercentage(calculateStrikeChance(weeksLeft))) {
      murderFighter(gameState, { ...job.order, managerId: manager.id });
      employee.job = null;
    } else {
      warnFollowedFightersManager(gameState, onJob);
    }
  }
}

// Returns whether the job is over, because of what happened to the fighter in the meantime.
function callOffPointlessJob(
  gameState: GameState,
  { manager, employee, job }: EmployeeOnJob,
): boolean {
  const { abilityName, targetId } = job.order;
  const fighter = findFighter(gameState, targetId);
  if (fighter === undefined) return false;
  const isYoursNow = abilityName === "murder-fighter" && fighter.managerId === manager.id;
  if (!fighter.isDead && !isYoursNow) return false;

  const { label } = abilityDefinitions[abilityName];
  employee.job = null;
  recordActivity(gameState, manager, {
    kind: "warning",
    topic: abilityName,
    subject: `${label} called off`,
    message: `${employee.name} has stopped following ${fighter.name}, who ${fighter.isDead ? "was found dead" : "fights for you now"}.`,
    people: [referToFighter(fighter)],
  });
  return true;
}

// The words are the same whoever is following them. Not knowing is the point.
function warnFollowedFightersManager(gameState: GameState, { manager, job }: EmployeeOnJob): void {
  const fighter = findFighter(gameState, job.order.targetId);
  if (fighter === undefined || fighter.managerId === manager.id) return;
  const owner = findManager(gameState, fighter.managerId);
  if (owner === undefined || !happensWithPercentage(noticeFollowerChance)) return;
  recordActivity(gameState, owner, {
    kind: "warning",
    topic: "do-surveillance",
    subject: `${fighter.name} is followed`,
    alert: "being-followed",
    message: `Somebody has been following ${fighter.name}. It could be a Private Agent looking for evidence, or a Hitman. A guard helps against only one of them.`,
    people: [referToFighter(fighter)],
  });
}
