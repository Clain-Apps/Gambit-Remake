import { writeMoney } from "@/client/ui/in-game/write-money";
import type { GameResults, ManagerResult } from "@/shared-types/game/game-results";
import type { AnyPortrait } from "@/shared-types/game/portrait";

export type Highlight = {
  title: string;
  name: string;
  portrait: AnyPortrait | null;
  detail: string;
};

// The best of the whole game, for whatever anybody did at all.
export function pickHighlights({ managers, fighters }: GameResults): Highlight[] {
  function praise(
    title: string,
    read: (manager: ManagerResult) => number,
    describe: (value: number, manager: ManagerResult) => string,
  ): Highlight[] {
    const [first, ...others] = managers;
    if (first === undefined) return [];
    const best = others.reduce(
      (top, manager) => (read(manager) > read(top) ? manager : top),
      first,
    );
    const value = read(best);
    if (value <= 0) return [];
    return [{ title, name: best.name, portrait: best.portrait, detail: describe(value, best) }];
  }

  const champion = fighters.toSorted(
    (first, second) => second.numberOfWins - first.numberOfWins,
  )[0];

  return [
    ...praise("Biggest fortune", readRichestMoment, (money, { record }) => {
      const week = record.history.find((snapshot) => snapshot.money === money)?.weekNumber;
      return `${writeMoney(money)} in week ${week}`;
    }),
    ...praise(
      "Sharpest gambler",
      ({ record }) => record.bettingProfit,
      (profit, { record }) =>
        `${writeMoney(profit)} up, winning ${record.betsWon} of ${record.betsPlaced} bets`,
    ),
    ...praise(
      "Best stable",
      ({ record }) => record.fightsWon,
      (wins) => `Their fighters won ${wins === 1 ? "1 fight" : `${wins} fights`}`,
    ),
    ...praise("Busiest schemer", countOrders, (orders) => `${orders} orders given`),
    ...praise(
      "Jailbird",
      ({ record }) => record.weeksInJail,
      (weeks) => `${weeks === 1 ? "1 week" : `${weeks} weeks`} behind bars`,
    ),
    ...(champion !== undefined && champion.numberOfWins > 0
      ? [
          {
            title: "Champion fighter",
            name: champion.name,
            portrait: champion.portrait,
            detail: `Won ${champion.numberOfWins} of ${champion.numberOfFights} fights`,
          },
        ]
      : []),
  ];
}

// Nothing for somebody who never had more than they started with.
function readRichestMoment({ record }: ManagerResult): number {
  const [start, ...weeks] = record.history.map(({ money }) => money);
  const peak = Math.max(0, ...weeks);
  return peak > (start ?? 0) ? peak : 0;
}

function countOrders({ record }: ManagerResult): number {
  return Object.values(record.orderCounts).reduce((total, count) => total + count, 0);
}
