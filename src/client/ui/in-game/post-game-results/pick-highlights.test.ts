import { expect, it } from "vitest";
import type { GameResults, ManagerResult } from "@/shared-types/game/game-results";
import { pickHighlights } from "./pick-highlights";

function createManagerResult(name: string, peakMoney: number): ManagerResult {
  return {
    id: name,
    name,
    portrait: null,
    hasGivenUp: false,
    money: 0,
    debt: 0,
    lawyerSkill: 0,
    strength: 0,
    numberOfFighters: 0,
    staff: [],
    record: {
      history: [
        { weekNumber: 0, money: 750, debt: 0, fighters: 0, staff: 0 },
        { weekNumber: 3, money: peakMoney, debt: 0, fighters: 0, staff: 0 },
      ],
      fightsWon: 0,
      prizeMoney: 0,
      betsPlaced: 0,
      betsWon: 0,
      amountStaked: 0,
      bettingProfit: -10,
      wagesPaid: 0,
      orderCounts: {},
      casesWon: 0,
      casesLost: 0,
      weeksInJail: 0,
      injuries: 0,
      fightersLost: 0,
    },
  };
}

it("praises only what somebody actually did", () => {
  const results: GameResults = {
    gameMode: "advanced",
    managers: [createManagerResult("Alice", 800), createManagerResult("Bob", 1200)],
    fighters: [],
  };
  expect(pickHighlights(results)).toEqual([
    { title: "Biggest fortune", name: "Bob", portrait: null, detail: "$1,200 in week 3" },
  ]);
});
