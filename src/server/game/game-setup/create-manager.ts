import type { Player } from "@/shared-types/player";
import type { Manager } from "../game-state";
import { gameSettings } from "../game-settings";

export function createManager(player: Player, allPlayers: Player[]): Manager {
  const rivals = allPlayers.filter(({ id }) => id !== player.id);
  return {
    id: player.id,
    name: player.name,
    isReady: false,
    hasGivenUp: false,
    money: gameSettings.startingMoney,
    actionPoints: gameSettings.managerActionPoints,
    isInJail: false,
    furtherWeeksInJail: 0,
    bet: null,
    employees: [],
    fighterFacts: new Map(),
    rivalFacts: new Map(rivals.map(({ id }) => [id, {}])),
    evidence: [],
    loan: null,
    activity: [],
    watcher: null,
    carriedOutRequestIds: new Set(),
  };
}
