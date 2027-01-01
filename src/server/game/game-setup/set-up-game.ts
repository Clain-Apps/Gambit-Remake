import type { FighterModelChoice } from "@/shared-types/game/fighter-look";
import type { GameMode } from "@/shared-types/game/game-mode";
import type { Player } from "@/shared-types/player";
import { dealFighterGenerations, dealManagerPortraits } from "../deal-portraits";
import type { GameState } from "../game-state";
import { gameSettings } from "../game-settings";
import { shuffle } from "../shuffle";
import { createFighter } from "./create-fighter";
import { createFightingRecords } from "./create-fighting-records";
import { createManager } from "./create-manager";
import { createProfessionals } from "./create-professionals";
import { nameFightersForTheirLooks } from "./name-fighters";
import { names, namesByFighterLook } from "./names";

export function setUpGame(
  players: Player[],
  fighterModels: FighterModelChoice = "latest",
  gameMode: GameMode = "advanced",
): GameState {
  const { fighterCount, professionalCount, fightsOfHistoryPerFighter } = gameSettings;
  const playerNames = players.map(({ name }) => name);
  // Names that belong to a fighter's look are kept for the fighter who has it.
  const unavailableNames = new Set([...playerNames, ...Object.values(namesByFighterLook).flat()]);
  const availableNames = shuffle(names.filter((name) => !unavailableNames.has(name)));
  const fighters = availableNames.slice(0, fighterCount).map(createFighter);
  dealFighterGenerations(fighters, fighterModels);
  nameFightersForTheirLooks(fighters, playerNames);
  createFightingRecords(fighters, fightsOfHistoryPerFighter);
  const portraits = dealManagerPortraits(players);

  return {
    gameMode,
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
