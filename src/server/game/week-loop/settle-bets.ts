import {
  betSizeLabels,
  calculateBetWinnings,
  calculateManagersCut,
  calculateManagersPrize,
  calculateStake,
} from "@/shared-game-rules/betting-rules";
import type { FightMoney, SettledBet } from "@/shared-types/game/fight-money";
import { calculateThisWeeksBonus } from "../fight-publicity";
import type { Fighter, GameState, Manager } from "../game-state";
import { recordActivity, referToFighter } from "../record-activity";

// The original game promised this share back after a draw, but took it a second time by mistake.
const shareReturnedAfterDraw = 0.9;

// Takes every stake and pays every winner, once, as soon as the fight ends.
export function settleBets(gameState: GameState, winner: Fighter | null): void {
  const fightBonus = calculateThisWeeksBonus(gameState);
  const settledBets = gameState.managers.map((manager) => {
    recordActivity(gameState, manager, {
      kind: "result",
      subject: winner === null ? "Fight drawn" : `${winner.name} won`,
      message:
        winner === null ? "This week's fight was a draw." : `${winner.name} won this week's fight.`,
      people: gameState.weekFighters.map(referToFighter),
    });
    return { manager, bet: settleBet(gameState, manager, winner, fightBonus) };
  });

  // The manager of the winner is paid out of everybody else's bets, so those come first.
  const totalCut = settledBets.reduce((total, { bet }) => total + (bet?.managersCut ?? 0), 0);
  for (const { manager, bet } of settledBets) {
    const isWinnersManager = winner !== null && winner.managerId === manager.id;
    const prize = isWinnersManager ? payPrize(gameState, manager, winner, fightBonus) : null;
    const cutFromRivals = isWinnersManager ? totalCut : 0;
    if (isWinnersManager && totalCut > 0) payCut(gameState, manager, winner, totalCut);
    manager.fightMoney = {
      bet,
      prize,
      cutFromRivals,
      fightBonus,
      moneyAfterwards: manager.money,
    };
  }
}

function settleBet(
  gameState: GameState,
  manager: Manager,
  winner: Fighter | null,
  fightBonus: number,
): SettledBet | null {
  const { weekFighters } = gameState;
  const fighter = weekFighters.find(({ id }) => id === manager.bet?.fighterId);
  if (manager.bet === null || fighter === undefined) return null;

  const settledBet = { ...manager.bet, fighterName: fighter.name };
  const betName = `${betSizeLabels[manager.bet.size].toLowerCase()} bet on ${fighter.name}`;
  function report(subject: string, moneyChange: number | undefined, message: string): void {
    recordActivity(gameState, manager, {
      kind: "money",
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
    return { ...settledBet, outcome: "not-counted", stake, paid: 0, managersCut: 0 };
  }
  manager.money -= stake;

  if (winner === null) {
    const returned = Math.round(stake * shareReturnedAfterDraw);
    manager.money += returned;
    report(
      "Bet drawn",
      returned - stake,
      `Your ${betName} staked $${stake}. After the draw, $${returned} came back.`,
    );
    return { ...settledBet, outcome: "drawn", stake, paid: returned, managersCut: 0 };
  }
  if (winner.id !== fighter.id) {
    report("Bet lost", -stake, `Your ${betName} lost. It cost $${stake}.`);
    return { ...settledBet, outcome: "lost", stake, paid: 0, managersCut: 0 };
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
  report(
    "Bet won",
    paid - stake,
    `Your ${betName} won. Staked $${stake}, paid $${paid}, up $${paid - stake}.${
      managersCut > 0 ? ` ${fighter.name}'s manager took a cut of $${managersCut}.` : ""
    }`,
  );
  return { ...settledBet, outcome: "won", stake, paid, managersCut };
}

function payPrize(
  gameState: GameState,
  manager: Manager,
  winner: Fighter,
  fightBonus: number,
): FightMoney["prize"] {
  const amount = calculateManagersPrize(fightBonus);
  manager.money += amount;
  recordActivity(gameState, manager, {
    kind: "money",
    subject: `${winner.name} prize`,
    moneyChange: amount,
    message: `Your fighter ${winner.name} won, which earned you $${amount} as their manager. You have $${manager.money}.`,
    people: [referToFighter(winner)],
  });
  return { fighterName: winner.name, amount };
}

function payCut(gameState: GameState, manager: Manager, winner: Fighter, amount: number): void {
  manager.money += amount;
  recordActivity(gameState, manager, {
    kind: "money",
    subject: `Cut of ${winner.name} bets`,
    moneyChange: amount,
    message: `Rivals won money on ${winner.name}, and your cut was $${amount}. You have $${manager.money}.`,
    people: [referToFighter(winner)],
  });
}
