import type { Player } from "@/shared-types/player";
import type { GameState } from "../game-state";
import { gameSettings } from "../game-settings";
import { shuffle } from "../shuffle";
import { createFighter } from "./create-fighter";
import { createFightingRecords } from "./create-fighting-records";
import { createManager } from "./create-manager";
import { createProfessionals } from "./create-professionals";
import { names } from "./names";

export function setUpGame(hostId: string, players: Player[]): GameState {
  const { fighterCount, professionalCount, fightsOfHistoryPerFighter } = gameSettings;
  const availableNames = shuffle(
    names.filter((name) => !players.some((player) => player.name === name)),
  );
  const fighters = availableNames.slice(0, fighterCount).map(createFighter);
  createFightingRecords(fighters, fightsOfHistoryPerFighter);

  return {
    hostId,
    managers: players.map((player) => createManager(player, players)),
    fighters,
    professionals: createProfessionals(
      availableNames.slice(fighterCount, fighterCount + professionalCount),
    ),
    jobSeekers: [],
    pastFights: [],
    weekNumber: 0,
    weekStage: "new-week-setup",
    weekFighters: [],
    managerOptionsSecondsRemaining: 0,
    orders: [],
    preFightNews: [],
    victory: null,
  };
}
