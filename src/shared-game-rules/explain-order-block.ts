import type { FighterRecord } from "@/shared-types/game/fighter";
import type { PendingLawsuit } from "@/shared-types/game/manager-office";
import type { AbilityName, OrderDraft } from "@/shared-types/game/order";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { abilityDefinitions, tournamentFighterCount } from "./ability-definitions";
import { calculatePrice, canEndEarly } from "./long-jobs";
import { gameContents, isAbilityInMode } from "./game-modes";
import { fighterFactCount, rivalFactCount } from "./fact-labels";
import { maximumPublicity } from "./publicity-rules";
import {
  explainWrongKindOfTarget,
  findPerformer,
  findTarget,
  listEveryone,
  listPerformers,
  type Performer,
  type Target,
} from "./find-people";
import { addTrainingExhaustion, isTooExhaustedToTrain } from "./training-rules";

// Where a blocked manager can do something about it.
export type Remedy = "job-seekers" | "loan-shark" | "staff";

export type Block = { reason: string; remedy?: Remedy };

export const maximumWeeklyPay = 10_000;

// These functions only look at what the player is allowed to see. The browser uses them to explain
// a choice, and the server uses the same ones to decide, so an explanation never gives away a secret.
export function explainDecisionBlock({ weekStage, office }: PlayerGameView): Block | null {
  if (office.hasGivenUp) return { reason: "You have given up, so you can only watch." };
  if (weekStage !== "manager-options") return { reason: "The manager options stage is over." };
  return null;
}

// What stops this ability whoever does it and whoever it is aimed at.
export function explainAbilityBlock(
  gameView: PlayerGameView,
  abilityName: AbilityName,
): Block | null {
  const decisionBlock = explainDecisionBlock(gameView);
  if (decisionBlock !== null) return decisionBlock;

  const ability = abilityDefinitions[abilityName];
  const { office, weekNumber, gameMode } = gameView;

  if (!isAbilityInMode(gameMode, abilityName)) {
    return { reason: "That is not part of this game." };
  }

  if (ability.availableFromWeek !== undefined && weekNumber < ability.availableFromWeek) {
    return { reason: `Opens in week ${ability.availableFromWeek}. It is week ${weekNumber}.` };
  }

  if (abilityName === "give-up" && office.money > 0) {
    return { reason: "You can only give up once you have no money left." };
  }

  const { requiredProfession } = ability;
  if (
    requiredProfession !== undefined &&
    !office.employees.some(({ profession }) => profession === requiredProfession)
  ) {
    return { reason: `You need a ${requiredProfession} on your staff.`, remedy: "job-seekers" };
  }

  if (abilityName === "domination-victory" && !office.hasEnoughFightersForTournament) {
    return {
      reason: `At least ${tournamentFighterCount} fighters must be under contract across all managers.`,
      remedy: "job-seekers",
    };
  }

  const priceBlock = explainPriceBlock(gameView, abilityName, null);
  if (priceBlock !== null) return priceBlock;

  if (abilityName === "prosecute-manager" && office.evidence.length === 0) {
    return {
      reason: "You have no evidence. A Private Agent's surveillance can gather it.",
      remedy: "staff",
    };
  }

  const performers = listPerformers(gameView, abilityName);
  if (performers.length === 0) {
    return {
      reason: `You have no ${ability.professions.join(" or ")}.`,
      remedy: "job-seekers",
    };
  }
  const performerBlocks = performers.map((performer) =>
    explainBusyPerformer(gameView, abilityName, performer),
  );
  if (performerBlocks.every((block) => block !== null)) {
    if (performerBlocks.length === 1) return performerBlocks[0];
    return { reason: "Everyone who can do this is already busy with something else." };
  }

  const attemptBlock = explainVictoryAttemptBlock(gameView, abilityName);
  if (attemptBlock !== null) return attemptBlock;

  if (ability.targetKind !== null && listTargets(gameView, abilityName).length === 0) {
    return {
      reason: "There is nobody to aim this at right now.",
      ...(ability.targetKind.startsWith("own-fighter") && { remedy: "job-seekers" as const }),
    };
  }

  return null;
}

function explainPriceBlock(
  { office, gameMode }: PlayerGameView,
  abilityName: AbilityName,
  performerId: string | null,
): Block | null {
  const price = calculatePrice(office.employees, abilityName, performerId);
  if (price <= office.money || abilityName === "give-up") return null;
  return {
    reason:
      office.money < 0
        ? `Your money is $${-office.money} below zero.`
        : `It costs $${price} and you have $${office.money}.`,
    ...(gameContents[gameMode].hasLoanShark && { remedy: "loan-shark" as const }),
  };
}

function explainVictoryAttemptBlock(gameView: PlayerGameView, abilityName: AbilityName) {
  if (!abilityName.endsWith("-victory")) return null;
  if (hasOrdered(gameView, abilityName, null)) {
    return { reason: "You are already attempting this." };
  }
  // There is only one final tournament, whoever pays for it.
  const attempt = gameView.announcedVictoryAttempts.find(
    ({ kind, manager }) =>
      abilityName === `${kind}-victory` &&
      (kind === "domination" || manager.id === gameView.playerId),
  );
  if (attempt === undefined) return null;
  const isYours = attempt.manager.id === gameView.playerId;
  return {
    reason: `${isYours ? "You are" : `${attempt.manager.name} is`} already attempting this. It is decided in week ${attempt.decisionWeek}.`,
  };
}

export function explainPerformerBlock(
  gameView: PlayerGameView,
  abilityName: AbilityName,
  performerId: string,
): Block | null {
  const performer = findPerformer(gameView, performerId);
  if (performer === undefined) return { reason: "They do not work for you." };
  if (!listPerformers(gameView, abilityName).some(({ id }) => id === performerId)) {
    const { professions } = abilityDefinitions[abilityName];
    return {
      reason: `${performer.name} cannot do this. It takes a ${professions.join(" or ")}.`,
      remedy: "job-seekers",
    };
  }
  return explainBusyPerformer(gameView, abilityName, performer);
}

// What an employee without time left is doing, and until when. Null when they are free, or have only
// just been hired.
export function describeCurrentWork({ office }: PlayerGameView, employeeId: string): string | null {
  const employee = office.employees.find(({ id }) => id === employeeId);
  if (employee === undefined || employee.actionPoints > 0) return null;
  const order =
    employee.job?.order ?? office.orders.find(({ performerId }) => performerId === employeeId);
  if (order === undefined) return null;

  const { label } = abilityDefinitions[order.abilityName];
  const work = order.targetName === null ? label : `${label} (${order.targetName})`;
  const end =
    employee.job === null
      ? "for the rest of this week"
      : `until the end of week ${employee.job.lastWeek}${canEndEarly(order.abilityName) ? " at the latest" : ""}`;
  return `${employee.name} is already busy with ${work}, ${end}.`;
}

function explainBusyPerformer(
  gameView: PlayerGameView,
  abilityName: AbilityName,
  performer: Performer,
): Block | null {
  if (performer.timeRemaining >= abilityDefinitions[abilityName].timeCost) return null;
  if (!performer.isManager) {
    const work = describeCurrentWork(gameView, performer.id);
    return { reason: work ?? `${performer.name} has no time left this week.` };
  }
  return {
    reason: gameView.office.isInJail
      ? "You are in jail, so you have no time of your own this week."
      : "You have no time of your own left this week.",
  };
}

export function explainTargetBlock(
  gameView: PlayerGameView,
  abilityName: AbilityName,
  targetId: string,
): Block | null {
  const { targetKind, isOncePerTarget, label } = abilityDefinitions[abilityName];
  if (targetKind === null) return { reason: "This has no target." };

  const target = findTarget(gameView, targetId);
  if (target === undefined) return { reason: "They are no longer available." };

  const wrongKind = explainWrongKindOfTarget(gameView, targetKind, target);
  if (wrongKind !== null) return { reason: wrongKind };

  if (isOncePerTarget && hasOrdered(gameView, abilityName, targetId)) {
    return {
      reason: `You already ordered ${label} on ${target.name} this week.`,
    };
  }
  const employeeOnIt = gameView.office.employees.find(
    ({ job }) =>
      job !== null && job.order.abilityName === abilityName && job.order.targetId === targetId,
  );
  if (employeeOnIt !== undefined && abilityName !== "prosecute-manager") {
    return { reason: `${employeeOnIt.name} is already on it.` };
  }
  if (
    abilityName === "promote-fighter" &&
    target.kind === "fighter" &&
    target.fighter.publicity >= maximumPublicity
  ) {
    return { reason: `${target.name} is already as famous as can be.` };
  }
  if (abilityName === "train-fighter") return explainTrainingBlock(gameView, target);
  if (abilityName === "research-fighter" || abilityName === "investigate-manager") {
    return explainNothingLeftToLearn(gameView, target);
  }
  if (abilityName === "prosecute-manager") {
    const block = explainBusyLawyers(gameView, targetId);
    if (block !== null) return block;
  }
  if (
    abilityName === "prosecute-manager" &&
    !gameView.office.evidence.some(({ accusedId }) => accusedId === targetId)
  ) {
    return { reason: `You have no evidence against ${target.name}.` };
  }
  return null;
}

// The lawyers on both sides of a lawsuit all work on it until it is heard.
function explainBusyLawyers({ office, playerId }: PlayerGameView, targetId: string): Block | null {
  const lawsuit = office.lawsuits.find((waiting) =>
    [waiting.prosecutorId, waiting.accusedId].includes(playerId),
  );
  if (lawsuit !== undefined) {
    return {
      reason:
        lawsuit.prosecutorId === playerId && lawsuit.accusedId === targetId
          ? "Your lawsuit against them is waiting for its trial. Add evidence to that one."
          : `Your lawyers are all on a court case until week ${lawsuit.trialWeek}.`,
    };
  }
  const isFiling = office.orders.some(
    ({ abilityName, isResolved }) => abilityName === "prosecute-manager" && !isResolved,
  );
  return isFiling ? { reason: "Your lawyers are already preparing a lawsuit." } : null;
}

function explainTrainingBlock(gameView: PlayerGameView, target: Target): Block | null {
  if (target.kind !== "fighter" || target.fighter.shape === null) return null;
  if (isTooExhaustedToTrain(predictExhaustion(gameView, target.fighter))) {
    return { reason: `${target.name} is too exhausted to train any more this week.` };
  }
  return null;
}

// How exhausted your fighter will be after the training you already ordered this week.
export function predictExhaustion(
  { office }: PlayerGameView,
  { id, shape }: FighterRecord,
): number {
  const sessionsOrdered = office.orders.filter(
    ({ abilityName, targetId, isResolved }) =>
      abilityName === "train-fighter" && targetId === id && !isResolved,
  ).length;
  return addTrainingExhaustion(shape?.exhaustion ?? 0, sessionsOrdered);
}

// The one you filed against this rival, while it waits for its trial.
export function findOwnLawsuit(
  { playerId, office }: PlayerGameView,
  accusedId: string,
): PendingLawsuit | undefined {
  return office.lawsuits.find(
    (lawsuit) => lawsuit.prosecutorId === playerId && lawsuit.accusedId === accusedId,
  );
}

function explainNothingLeftToLearn(gameView: PlayerGameView, target: Target): Block | null {
  if (target.kind === "job-seeker" || countFactsLeftToLearn(gameView, target) > 0) return null;
  return { reason: `You already learned everything about ${target.name} this week.` };
}

// How many facts about them you have not learned this week.
export function countFactsLeftToLearn({ weekNumber }: PlayerGameView, target: Target): number {
  if (target.kind === "job-seeker") return 0;
  const facts = Object.values(
    target.kind === "fighter" ? target.fighter.facts : target.rival.facts,
  );
  const learnedThisWeek = facts.filter(({ observedInWeek }) => observedInWeek === weekNumber);
  const numberOfFacts = target.kind === "fighter" ? fighterFactCount : rivalFactCount;
  return numberOfFacts - learnedThisWeek.length;
}

function hasOrdered(
  { office }: PlayerGameView,
  abilityName: AbilityName,
  targetId: string | null,
): boolean {
  return office.orders.some(
    (order) => order.abilityName === abilityName && order.targetId === targetId,
  );
}

// Everyone this ability could be aimed at right now.
export function listTargets(gameView: PlayerGameView, abilityName: AbilityName): Target[] {
  return listEveryone(gameView).filter(
    ({ id }) => explainTargetBlock(gameView, abilityName, id) === null,
  );
}

export function explainWeeklyPayBlock(weeklyPay: number | null): Block | null {
  if (weeklyPay === null || !Number.isInteger(weeklyPay) || weeklyPay < 1) {
    return { reason: "Enter a weekly offer in whole dollars." };
  }
  if (weeklyPay > maximumWeeklyPay) {
    return { reason: `Offer at most $${maximumWeeklyPay} a week.` };
  }
  return null;
}

// The full check of a finished order.
export function explainOrderBlock(gameView: PlayerGameView, order: OrderDraft): Block | null {
  const { abilityName, performerId, targetId, weeklyPay, evidenceIds } = order;
  const block =
    explainAbilityBlock(gameView, abilityName) ??
    explainPerformerBlock(gameView, abilityName, performerId) ??
    explainPriceBlock(gameView, abilityName, performerId);
  if (block !== null) return block;

  if (abilityDefinitions[abilityName].targetKind === null) {
    return targetId === null ? null : { reason: "This has no target." };
  }
  if (targetId === null) return { reason: "Choose who this is aimed at." };
  const targetBlock = explainTargetBlock(gameView, abilityName, targetId);
  if (targetBlock !== null) return targetBlock;

  if (abilityName === "offer-contract") return explainWeeklyPayBlock(weeklyPay);
  if (abilityName === "prosecute-manager") return explainEvidenceBlock(gameView, order);
  if (evidenceIds.length > 0) return { reason: "Evidence is only used in court." };
  return null;
}

export function explainPersonalOfferBlock(
  { office }: PlayerGameView,
  professionalId: string,
): Block | null {
  if (office.personalOffers.some(({ id }) => id === professionalId)) return null;
  return { reason: "They are no longer offering this." };
}

export function explainAddedEvidenceBlock(
  gameView: PlayerGameView,
  { lawsuitId, evidenceIds }: { lawsuitId: string; evidenceIds: string[] },
): Block | null {
  const lawsuit = gameView.office.lawsuits.find(
    ({ id, prosecutorId }) => id === lawsuitId && prosecutorId === gameView.playerId,
  );
  if (lawsuit === undefined) return { reason: "That is not a lawsuit of yours." };
  return explainEvidenceBlock(gameView, { targetId: lawsuit.accusedId, evidenceIds });
}

function explainEvidenceBlock(
  { office }: PlayerGameView,
  { targetId, evidenceIds }: Pick<OrderDraft, "targetId" | "evidenceIds">,
): Block | null {
  if (evidenceIds.length === 0) return { reason: "Choose at least one piece of evidence." };
  const isUsable = evidenceIds.every((evidenceId) =>
    office.evidence.some(({ id, accusedId }) => id === evidenceId && accusedId === targetId),
  );
  if (!isUsable || new Set(evidenceIds).size !== evidenceIds.length) {
    return { reason: "That evidence cannot be used against them." };
  }
  return null;
}
