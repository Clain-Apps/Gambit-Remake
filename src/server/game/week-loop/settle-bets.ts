import {
  betSizeLabels,
  calculateBetWinnings,
  calculateOwnerWinnings,
  calculateStake,
} from "@/shared-game-rules/betting-rules";
import type { FightMoney, SettledBet } from "@/shared-types/game/fight-money";
import type { Fighter, GameState, Manager } from "../game-state";
import { recordActivity, referToFighter } from "../record-activity";

// The original game promised this share back after a draw, but took it a second time by mistake.
const shareReturnedAfterDraw = 0.9;

// Takes every stake and pays every winner, once, as soon as the fight ends.
export function settleBets(gameState: GameState, winner: Fighter | null): void {
  for (const manager of gameState.managers) {
    recordActivity(gameState, manager, {
      kind: "result",
      subject: winner === null ? "Fight drawn" : `${winner.name} won`,
      message:
        winner === null ? "This week's fight was a draw." : `${winner.name} won this week's fight.`,
      people: gameState.weekFighters.map(referToFighter),
    });
    const bet = settleBet(gameState, manager, winner);
    const prize = payOwnerWinnings(gameState, manager, winner);
    manager.fightMoney = {
      bet,
      prize,
      publicityBonus: measurePublicityBonus(gameState, manager, winner, bet),
      moneyAfterwards: manager.money,
    };
  }
}

function settleBet(
  gameState: GameState,
  manager: Manager,
  winner: Fighter | null,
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
    return { ...settledBet, outcome: "not-counted", stake, paid: 0 };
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
    return { ...settledBet, outcome: "drawn", stake, paid: returned };
  }
  if (winner.id !== fighter.id) {
    report("Bet lost", -stake, `Your ${betName} lost. It cost $${stake}.`);
    return { ...settledBet, outcome: "lost", stake, paid: 0 };
  }
  const isOwnFighter = winner.managerId === manager.id;
  const winnings = calculateBetWinnings({
    stake,
    numberOfFighters: weekFighters.length,
    totalPublicity: addUpPublicity(weekFighters),
    ownFighterPublicity: isOwnFighter ? winner.publicity : 0,
  });
  manager.money += winnings;
  report(
    "Bet won",
    winnings - stake,
    `Your ${betName} won. Staked $${stake}, paid $${winnings}, up $${winnings - stake}.`,
  );
  return { ...settledBet, outcome: "won", stake, paid: winnings };
}

function addUpPublicity(fighters: Fighter[]): number {
  return fighters.reduce((total, { publicity }) => total + publicity, 0);
}

// How much less the manager of the winner would have been paid if nobody had heard of the winner.
function measurePublicityBonus(
  { weekFighters }: GameState,
  manager: Manager,
  winner: Fighter | null,
  bet: SettledBet | null,
): number {
  if (winner === null || winner.managerId !== manager.id) return 0;
  const prizeBonus = calculateOwnerWinnings(winner.publicity) - calculateOwnerWinnings(0);
  if (bet?.outcome !== "won") return prizeBonus;
  const paidWithoutPublicity = calculateBetWinnings({
    stake: bet.stake,
    numberOfFighters: weekFighters.length,
    totalPublicity: addUpPublicity(weekFighters) - winner.publicity,
    ownFighterPublicity: 0,
  });
  return prizeBonus + bet.paid - paidWithoutPublicity;
}

function payOwnerWinnings(
  gameState: GameState,
  manager: Manager,
  winner: Fighter | null,
): FightMoney["prize"] {
  if (winner === null || winner.managerId !== manager.id) return null;
  const ownerWinnings = calculateOwnerWinnings(winner.publicity);
  manager.money += ownerWinnings;
  recordActivity(gameState, manager, {
    kind: "money",
    subject: `${winner.name} prize`,
    moneyChange: ownerWinnings,
    message: `Your fighter ${winner.name} won, which earned you $${ownerWinnings} as their manager. You have $${manager.money}.`,
    people: [referToFighter(winner)],
  });
  return { fighterName: winner.name, amount: ownerWinnings };
}
