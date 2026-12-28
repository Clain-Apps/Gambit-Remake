import type { FighterModelChoice } from "@/shared-types/game/fighter-look";
import type { Player } from "@/shared-types/player";
import { dealFighterGenerations, dealManagerPortraits } from "../deal-portraits";
import type { GameState } from "../game-state";
import { gameSettings } from "../game-settings";
import { shuffle } from "../shuffle";
import { createFighter } from "./create-fighter";
import { createFightingRecords } from "./create-fighting-records";
import { createManager } from "./create-manager";
import { createProfessionals } from "./create-professionals";
import { names } from "./names";

export function setUpGame(
  players: Player[],
  fighterModels: FighterModelChoice = "latest",
): GameState {
  const { fighterCount, professionalCount, fightsOfHistoryPerFighter } = gameSettings;
  const availableNames = shuffle(
    names.filter((name) => !players.some((player) => player.name === name)),
  );
  const fighters = availableNames.slice(0, fighterCount).map(createFighter);
  dealFighterGenerations(fighters, fighterModels);
  createFightingRecords(fighters, fightsOfHistoryPerFighter);
  const portraits = dealManagerPortraits(players);

  return {
    hasStartedAlone: players.length === 1,
    clock: { pausedAt: null, millisecondsPaused: 0 },
    disconnectedPlayers: [],
    managers: players.map((player, index) => createManager(player, players, portraits[index])),
    fighters,
    professionals: createProfessionals(
      availableNames.slice(fighterCount, fighterCount + professionalCount),
    ),
    jobSeekers: [],
    pastFights: [],
    weekNumber: 0,
    weekStage: "new-week-setup",
    weekFighters: [],
    lastWeekFighters: [],
    upcomingFights: [],
    fight: null,
    managerOptionsSecondsRemaining: 0,
    orders: [],
    lawsuits: [],
    preFightNews: [],
    newspaperOnShow: null,
    announcedVictoryAttempts: [],
    victoryAttempts: [],
    victoryAttemptOnShow: null,
    courtCaseOnShow: null,
    tournamentHost: null,
    finalTournament: null,
    victory: null,
  };
}
