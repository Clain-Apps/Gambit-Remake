import type { ManagerRecord, WeekSnapshot } from "@/shared-types/game/game-results";
import { listFightersOfManager } from "./find-in-game";
import type { GameState, Manager } from "./game-state";

export function createManagerRecord(startingMoney: number): ManagerRecord {
  return {
    history: [{ weekNumber: 0, money: startingMoney, debt: 0, fighters: 0, staff: 0 }],
    fightsWon: 0,
    prizeMoney: 0,
    betsPlaced: 0,
    betsWon: 0,
    amountStaked: 0,
    bettingProfit: 0,
    wagesPaid: 0,
    orderCounts: {},
    casesWon: 0,
    casesLost: 0,
    weeksInJail: 0,
    injuries: 0,
    fightersLost: 0,
  };
}

// The weeks so far, with where the manager stands now as the latest of them.
export function addThisWeek(gameState: GameState, manager: Manager): WeekSnapshot[] {
  const { weekNumber } = gameState;
  const { record, money, loan, employees, id } = manager;
  return [
    ...record.history.filter((week) => week.weekNumber < weekNumber),
    {
      weekNumber,
      money,
      debt: loan?.debt ?? 0,
      fighters: listFightersOfManager(gameState, id).length,
      staff: employees.length,
    },
  ];
}
