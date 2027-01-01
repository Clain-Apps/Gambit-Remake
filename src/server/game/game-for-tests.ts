import { vi } from "vitest";
import type { Profession } from "@/shared-types/game/employee";
import type { CommandAnswer, ManagerDecision } from "@/shared-types/game/manager-command";
import type { AbilityName, OrderDraft } from "@/shared-types/game/order";
import type { Evidence } from "@/shared-types/game/manager-office";
import { createFighter } from "./game-setup/create-fighter";
import { setUpGame } from "./game-setup/set-up-game";
import type { Fighter, GameState, Manager } from "./game-state";
import { carryOutCommand } from "./manager-decisions/carry-out-command";
import { setUpNewWeek } from "./week-loop/set-up-new-week";

// Only for tests: puts a game in a chosen situation without playing up to it.
export const aliceId = "alice-id";
export const bobId = "bob-id";

export type TestGame = { gameState: GameState; alice: Manager; bob: Manager };

// Alice and Bob in the manager options stage of week 1, with Robert and Seth in the fight.
export function createTestGame(): TestGame {
  const gameState = setUpGame([
    { id: aliceId, name: "Alice" },
    { id: bobId, name: "Bob" },
  ]);
  setUpNewWeek(gameState);
  gameState.weekStage = "manager-options";
  gameState.weekFighters = [];
  addFighterToFight(gameState, "Robert");
  addFighterToFight(gameState, "Seth");
  const [alice, bob] = gameState.managers;
  return { gameState, alice, bob };
}

export function addFighterToFight(gameState: GameState, name: string): Fighter {
  const fighter = { ...createFighter(name), id: `${name.toLowerCase()}-id` };
  gameState.fighters.push(fighter);
  gameState.weekFighters.push(fighter);
  for (const manager of gameState.managers) manager.fighterFacts.set(fighter.id, {});
  return fighter;
}

export function hireForTest(
  manager: Manager,
  name: string,
  profession: Profession,
  skill = 2,
): string {
  const id = `${name.toLowerCase()}-id`;
  manager.employees.push({
    id,
    name,
    portrait: null,
    profession,
    skill,
    actionPoints: 1,
    contract: { weeklyPay: 10, weeksRemaining: 3 },
    job: null,
  });
  return id;
}

export function signFighterForTest(manager: Manager, fighter: Fighter): void {
  fighter.managerId = manager.id;
  fighter.contract = { weeklyPay: 10, weeksRemaining: 3 };
}

export function giveEvidenceForTest(
  manager: Manager,
  accused: Manager,
  crime: Evidence["crime"] = "assault-fighter",
): string {
  const id = `evidence-${manager.evidence.length + 1}`;
  manager.evidence.push({
    id,
    accusedId: accused.id,
    accusedName: accused.name,
    crime,
    weekNumber: 1,
    description: "Seen in the act.",
  });
  return id;
}

let lastRequestNumber = 0;

export function decide(
  gameState: GameState,
  manager: Manager,
  decision: ManagerDecision,
): CommandAnswer {
  lastRequestNumber += 1;
  return carryOutCommand(gameState, manager.id, {
    requestId: `request-${lastRequestNumber}`,
    weekNumber: gameState.weekNumber,
    decision,
  });
}

export function giveOrder(
  gameState: GameState,
  manager: Manager,
  abilityName: AbilityName,
  details: Partial<OrderDraft> = {},
): CommandAnswer {
  return decide(gameState, manager, {
    kind: "give-order",
    order: {
      abilityName,
      performerId: manager.id,
      targetId: null,
      weeklyPay: null,
      evidenceIds: [],
      ...details,
    },
  });
}

export function readMessages(manager: Manager): string {
  return manager.activity.map(({ message }) => message).join("\n");
}

export function createTestAnnouncements() {
  return {
    bringPlayersIntoGame: vi.fn(),
    sendGameView: vi.fn(),
    sendGameDisplayView: vi.fn(),
    announceGamesBeingPlayed: vi.fn(),
    readIsOnGameDisplay: () => false,
    gameFinished: vi.fn(),
  };
}
