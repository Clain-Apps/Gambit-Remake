import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { calculateSinisterStrength, calculateTotalSkill } from "@/shared-game-rules/find-people";
import { weeksUntilVictoryIsDecided } from "@/shared-game-rules/long-jobs";
import type { AnnouncedVictoryAttempt, VictoryAttempt } from "@/shared-types/game/win-conditions";
import { findManager } from "../find-in-game";
import type { GameState, Manager, ManagerOrder } from "../game-state";
import { identifyManager } from "../identify-manager";
import { publishManagerNews } from "../publish-news";
import { recordActivity, referToManager } from "../record-activity";
import { findOrderingManager } from "./order-participants";

type VictoryKind = AnnouncedVictoryAttempt["kind"];

const victoryNames: Record<VictoryKind, string> = {
  wealth: "Wealth Victory",
  sinister: "Sinister Victory",
  domination: "Domination Victory",
};

const waysToStopThem: Record<VictoryKind, string> = {
  wealth: "One rival with more cash and at least as much lawyer skill is enough to stop it.",
  sinister:
    "It fails unless their gang is stronger than the average rival's, so hire Thugs and Hitmen.",
  domination: "Sign and train fighters: whoever manages the champion wins the game.",
};

// Everybody hears about it now, and has some weeks to do something about it.
export function announceVictoryAttempt(gameState: GameState, order: ManagerOrder): void {
  const manager = findOrderingManager(gameState, order);
  const kind = order.abilityName.replace("-victory", "") as VictoryKind;
  const tournament = gameState.announcedVictoryAttempts.find(
    (attempt) => attempt.kind === "domination",
  );
  if (kind === "domination" && tournament !== undefined) {
    payBackSecondTournament(gameState, manager, tournament.manager.name);
    return;
  }

  const decisionWeek = gameState.weekNumber + weeksUntilVictoryIsDecided;
  gameState.announcedVictoryAttempts.push({
    id: order.id,
    kind,
    manager: identifyManager(manager),
    decisionWeek,
  });
  const announcement = `${manager.name} is attempting a ${victoryNames[kind]}. It is decided in week ${decisionWeek}, before the fight.`;
  publishManagerNews(
    gameState,
    "victory-attempt-announced",
    `${manager.name} wants it all`,
    announcement,
  );
  for (const rival of listRivals(gameState, manager)) {
    recordActivity(gameState, rival, {
      kind: "warning",
      topic: "victory",
      subject: `${manager.name} may win soon`,
      alert: "victory-attempt",
      message: `${announcement} ${waysToStopThem[kind]}`,
      people: [referToManager(manager)],
    });
  }
}

// Two managers can order one in the same week without knowing. Only the first of them pays.
function payBackSecondTournament(gameState: GameState, manager: Manager, hostName: string): void {
  const { moneyCost } = abilityDefinitions["domination-victory"];
  manager.money += moneyCost;
  recordActivity(gameState, manager, {
    kind: "money",
    topic: "domination-victory",
    subject: "Tournament money back",
    moneyChange: moneyCost,
    message: `${hostName} had already paid for the final tournament, so you got your $${moneyCost} back.`,
  });
}

// Settles every attempt that is due this week. The stages after this one show it to everybody.
export function decideVictoryAttempts(gameState: GameState): void {
  const { announcedVictoryAttempts, weekNumber } = gameState;
  const dueAttempts = announcedVictoryAttempts.filter(
    ({ decisionWeek }) => decisionWeek <= weekNumber,
  );
  gameState.announcedVictoryAttempts = announcedVictoryAttempts.filter(
    (attempt) => !dueAttempts.includes(attempt),
  );
  for (const { id, kind, manager: caller } of dueAttempts) {
    const manager = findManager(gameState, caller.id);
    if (manager === undefined || manager.hasGivenUp) continue;
    if (kind === "domination") {
      // The tournament itself has its own stage.
      gameState.tournamentHost = caller;
      continue;
    }
    const isSuccessful =
      kind === "wealth"
        ? succeedsWithWealth(gameState, manager)
        : succeedsWithGang(gameState, manager);
    gameState.victoryAttempts.push({
      id,
      kind,
      caller,
      rivals: listRivals(gameState, manager)
        .filter(({ hasGivenUp }) => !hasGivenUp)
        .map(identifyManager),
      isSuccessful,
    });
    // The game is won, so nothing after this matters.
    if (isSuccessful) return;
  }
}

// Wins unless one rival has both more money and lawyers at least as good.
function succeedsWithWealth(gameState: GameState, manager: Manager): boolean {
  const lawyerSkill = calculateTotalSkill(manager.employees, "Lawyer");
  return !listRivals(gameState, manager).some(
    (rival) =>
      rival.money > manager.money && calculateTotalSkill(rival.employees, "Lawyer") >= lawyerSkill,
  );
}

// Wins with more strength than the average rival still free to fight back.
function succeedsWithGang(gameState: GameState, manager: Manager): boolean {
  const rivalStrengths = listRivals(gameState, manager)
    .filter(({ hasGivenUp, isInJail }) => !hasGivenUp && !isInJail)
    .map(({ employees }) => calculateSinisterStrength(employees));
  const totalRivalStrength = rivalStrengths.reduce((total, strength) => total + strength, 0);
  const averageRivalStrength = totalRivalStrength / Math.max(1, rivalStrengths.length);
  return calculateSinisterStrength(manager.employees) > averageRivalStrength;
}

function listRivals({ managers }: GameState, manager: Manager): Manager[] {
  return managers.filter(({ id }) => id !== manager.id);
}

// Once everybody has watched it: the game is won, or the failure makes the news.
export function finishVictoryAttempt(
  gameState: GameState,
  { kind, caller, isSuccessful: isVictory }: VictoryAttempt,
): void {
  const manager = findManager(gameState, caller.id);
  if (manager === undefined) return;
  const attempt = victoryNames[kind];
  recordActivity(gameState, manager, {
    kind: isVictory ? "result" : "warning",
    topic: "victory",
    subject: isVictory ? "You won the game" : `${attempt} failed`,
    message: isVictory
      ? `Your ${attempt} succeeded. You have won the game.`
      : `Your ${attempt} failed. The money is gone.`,
  });
  if (isVictory) {
    gameState.victory = { kind, playerId: manager.id, playerName: manager.name };
    return;
  }
  publishManagerNews(
    gameState,
    "victory-attempt-failed",
    `${manager.name}'s bid for power fails!`,
    `${manager.name} attempted a ${attempt} and failed.`,
  );
}
