import {
  betSizeLabels,
  calculateBetWinnings,
  calculateManagersCut,
  calculateManagersPrize,
  calculateStake,
} from "@/shared-game-rules/betting-rules";
import { calculateThisWeeksBonus } from "../fight-publicity";
import type { Fighter, GameState, Manager } from "../game-state";
import { recordActivity, referToFighter } from "../record-activity";

// The original game promised this share back after a draw, but took it a second time by mistake.
const shareReturnedAfterDraw = 0.9;

// Takes every stake and pays every winner, once, as soon as the fight ends.
export function settleBets(gameState: GameState, winner: Fighter | null): void {
  const fightBonus = calculateThisWeeksBonus(gameState);
  // The manager of the winner is paid out of everybody else's bets, so those come first.
  let totalCut = 0;
  for (const manager of gameState.managers) {
    recordActivity(gameState, manager, {
      kind: "result",
      topic: "bet",
      subject: winner === null ? "Fight drawn" : `${winner.name} won`,
      message:
        winner === null ? "This week's fight was a draw." : `${winner.name} won this week's fight.`,
      people: gameState.weekFighters.map(referToFighter),
    });
    totalCut += settleBet(gameState, manager, winner, fightBonus);
  }

  const winnersManager = gameState.managers.find(({ id }) => id === winner?.managerId);
  if (winner === null || winnersManager === undefined) return;
  winnersManager.record.fightsWon += 1;
  payPrize(gameState, winnersManager, winner, fightBonus);
  if (totalCut > 0) payCut(gameState, winnersManager, winner, totalCut);
}

// Answers with what the winner's manager gets out of it.
function settleBet(
  gameState: GameState,
  manager: Manager,
  winner: Fighter | null,
  fightBonus: number,
): number {
  const { weekFighters } = gameState;
  const fighter = weekFighters.find(({ id }) => id === manager.bet?.fighterId);
  if (manager.bet === null || fighter === undefined) return 0;

  const betName = `${betSizeLabels[manager.bet.size].toLowerCase()} bet on ${fighter.name}`;
  function report(subject: string, moneyChange: number | undefined, message: string): void {
    recordActivity(gameState, manager, {
      kind: "money",
      topic: "bet",
      subject,
      moneyChange,
      message: `${message} You have $${manager.money}.`,
      people: fighter && [referToFighter(fighter)],
    });
  }

  const stake = calculateStake(manager.money, manager.bet.size);
  if (stake === 0) {
    report(
      "Bet not counted",
      undefined,
      `Your ${betName} did not count, because there was no money left to stake.`,
    );
    return 0;
  }
  manager.money -= stake;
  const { record } = manager;
  record.betsPlaced += 1;
  record.amountStaked += stake;
  record.bettingProfit -= stake;

  if (winner === null) {
    const returned = Math.round(stake * shareReturnedAfterDraw);
    manager.money += returned;
    record.bettingProfit += returned;
    report(
      "Bet drawn",
      returned - stake,
      `Your ${betName} staked $${stake}. After the draw, $${returned} came back.`,
    );
    return 0;
  }
  if (winner.id !== fighter.id) {
    report("Bet lost", -stake, `Your ${betName} lost. It cost $${stake}.`);
    return 0;
  }
  const isOwnFighter = winner.managerId === manager.id;
  const winnings = calculateBetWinnings({
    stake,
    numberOfFighters: weekFighters.length,
    fightBonus,
    isOwnFighter,
  });
  const managersCut =
    winner.managerId === null || isOwnFighter ? 0 : calculateManagersCut(winnings);
  const paid = winnings - managersCut;
  manager.money += paid;
  record.betsWon += 1;
  record.bettingProfit += paid;
  report(
    "Bet won",
    paid - stake,
    `Your ${betName} won. Staked $${stake}, paid $${paid}, up $${paid - stake}.${
      managersCut > 0 ? ` ${fighter.name}'s manager took a cut of $${managersCut}.` : ""
    }`,
  );
  return managersCut;
}

function payPrize(
  gameState: GameState,
  manager: Manager,
  winner: Fighter,
  fightBonus: number,
): void {
  const amount = calculateManagersPrize(fightBonus);
  manager.money += amount;
  manager.record.prizeMoney += amount;
  recordActivity(gameState, manager, {
    kind: "money",
    topic: "fight",
    subject: `${winner.name} prize`,
    moneyChange: amount,
    message: `Your fighter ${winner.name} won, which earned you $${amount} as their manager. You have $${manager.money}.`,
    people: [referToFighter(winner)],
  });
}

function payCut(gameState: GameState, manager: Manager, winner: Fighter, amount: number): void {
  manager.money += amount;
  manager.record.prizeMoney += amount;
  recordActivity(gameState, manager, {
    kind: "money",
    topic: "bet",
    subject: `Cut of ${winner.name} bets`,
    moneyChange: amount,
    message: `Rivals won money on ${winner.name}, and your cut was $${amount}. You have $${manager.money}.`,
    people: [referToFighter(winner)],
  });
}
