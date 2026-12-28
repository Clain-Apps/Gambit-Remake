import type { PortraitName } from "@/shared-types/game/portrait";
import type { Player } from "@/shared-types/player";
import type { Manager } from "../game-state";
import { gameSettings } from "../game-settings";
import { createManagerRecord } from "../manager-record";

export function createManager(
  player: Player,
  allPlayers: Player[],
  portrait: PortraitName,
): Manager {
  const rivals = allPlayers.filter(({ id }) => id !== player.id);
  return {
    id: player.id,
    name: player.name,
    portrait,
    hasArrived: false,
    isReady: false,
    hasGivenUp: false,
    money: gameSettings.startingMoney,
    actionPoints: gameSettings.managerActionPoints,
    isInJail: false,
    furtherWeeksInJail: 0,
    bet: null,
    employees: [],
    formerEmployeeIds: new Set(),
    personalOffers: [],
    fighterFacts: new Map(),
    rivalFacts: new Map(rivals.map(({ id }) => [id, {}])),
    evidence: [],
    loan: null,
    record: createManagerRecord(gameSettings.startingMoney),
    activity: [],
    watchers: [],
    carriedOutRequestIds: new Set(),
  };
}
