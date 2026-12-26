import { tournamentFighterCount } from "@/shared-game-rules/ability-definitions";
import type { FighterRecord } from "@/shared-types/game/fighter";
import type { ManagerOffice, PendingLawsuit } from "@/shared-types/game/manager-office";
import type { Order } from "@/shared-types/game/order";
import { readAllFighterFacts } from "./fighter-knowledge";
import { listTournamentCandidates } from "./final-tournament/choose-tournament-fighters";
import { findFighter, findManager, listFightersOfManager } from "./find-in-game";
import { gameSettings } from "./game-settings";
import type { Fighter, GameState, Manager, ManagerOrder } from "./game-state";

// One manager's private operation: their own people and money, and only what they have learned about
// anyone else.
export function createManagerOffice(gameState: GameState, managerId: string): ManagerOffice {
  const manager = findManager(gameState, managerId);
  if (manager === undefined) throw new Error("Only a manager in this game has an office.");

  return {
    money: manager.money,
    personalTime: {
      remaining: manager.actionPoints,
      capacity: manager.isInJail ? 0 : gameSettings.managerActionPoints,
    },
    isInJail: manager.isInJail,
    furtherWeeksInJail: manager.furtherWeeksInJail,
    hasGivenUp: manager.hasGivenUp,
    bet: manager.bet,
    fighters: createFighterRecords(gameState, manager),
    employees: manager.employees,
    jobSeekers: gameState.jobSeekers,
    personalOffers: manager.personalOffers,
    rivals: gameState.managers
      .filter(({ id }) => id !== managerId)
      .map(({ id, name, portrait, hasGivenUp }) => ({
        id,
        name,
        portrait,
        hasGivenUp,
        facts: manager.rivalFacts.get(id) ?? {},
      })),
    evidence: manager.evidence,
    lawsuits: listLawsuits(gameState, managerId),
    loan: manager.loan,
    orders: gameState.orders
      .filter((order) => order.managerId === managerId)
      .map(createOrderForManager),
    activity: manager.activity,
    hasEnoughFightersForTournament:
      listTournamentCandidates(gameState).length >= tournamentFighterCount,
  };
}

function createFighterRecords(gameState: GameState, manager: Manager): FighterRecord[] {
  const ownFighters = listFightersOfManager(gameState, manager.id).map((fighter) => ({
    id: fighter.id,
    name: fighter.name,
    portrait: fighter.portrait,
    publicity: fighter.publicity,
    isYours: true,
    isDead: false,
    facts: readAllFighterFacts(gameState, fighter),
    contract: fighter.contract,
    shape: {
      exhaustion: fighter.exhaustion,
      injuredUntilWeek:
        fighter.injuredUntilWeek >= gameState.weekNumber ? fighter.injuredUntilWeek : null,
    },
    requestedContract: fighter.requestedContract,
  }));

  const otherFighters = [...manager.fighterFacts].flatMap(([fighterId, facts]) => {
    const fighter = findFighter(gameState, fighterId);
    if (fighter === undefined || fighter.managerId === manager.id) return [];
    return [
      {
        id: fighter.id,
        name: fighter.name,
        portrait: fighter.portrait,
        publicity: fighter.publicity,
        isYours: false,
        isDead: fighter.isDead,
        facts,
        contract: null,
        shape: null,
        requestedContract: findPublicContractRequest(gameState, fighter),
      },
    ];
  });

  return [...ownFighters, ...otherFighters];
}

// The accused knows about the lawsuit, but not what evidence there is.
function listLawsuits({ lawsuits }: GameState, managerId: string): PendingLawsuit[] {
  return lawsuits
    .filter(({ prosecutorId, accusedId }) => [prosecutorId, accusedId].includes(managerId))
    .map(({ id, prosecutorId, accusedId, trialWeek, evidence }) => ({
      id,
      prosecutorId,
      accusedId,
      trialWeek,
      evidence: prosecutorId === managerId ? evidence : [],
    }));
}

// A rival's fighter may be asking their own manager for a new contract, which stays between them.
function findPublicContractRequest({ jobSeekers }: GameState, fighter: Fighter) {
  return jobSeekers.find(({ id }) => id === fighter.id)?.requestedContract ?? null;
}

function createOrderForManager(order: ManagerOrder): Order {
  return {
    id: order.id,
    abilityName: order.abilityName,
    performerId: order.performerId,
    performerName: order.performerName,
    targetId: order.targetId,
    targetName: order.targetName,
    weeklyPay: order.weeklyPay,
    evidenceIds: order.evidenceIds,
    isResolved: order.isResolved,
  };
}
