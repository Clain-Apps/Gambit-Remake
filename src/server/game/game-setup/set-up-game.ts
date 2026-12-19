import type { Player } from "@/shared-types/player";
import type { GameState } from "../game-state";
import { createEmployee } from "./create-employee";
import { createFighter } from "./create-fighter";
import { gameSettings } from "../game-settings";
import { shuffle } from "../shuffle";

// Placeholder names. There must be at least as many as fighters and employees combined.
const placeholderNames = [
  "Arthur",
  "Boris",
  "Cedric",
  "Dexter",
  "Edgar",
  "Felix",
  "Gus",
  "Hector",
  "Igor",
  "Jasper",
  "Klaus",
  "Leroy",
  "Magnus",
  "Nigel",
  "Otto",
  "Percy",
  "Quentin",
  "Rufus",
  "Stanley",
  "Tobias",
];

export function setUpGame(hostId: string, players: Player[]): GameState {
  const { fighterCount, employeeCount } = gameSettings;
  const names = shuffle(placeholderNames);

  return {
    hostId,
    players: players.map((player) => ({ ...player, isReady: false })),
    fighters: names.slice(0, fighterCount).map(createFighter),
    employees: names.slice(fighterCount, fighterCount + employeeCount).map(createEmployee),
    // Placeholder history: no simulated fights before week 1.
    pastFights: [],
    weekNumber: 0,
    weekStage: "new-week-setup",
    weekFighters: [],
    managerOptionsSecondsRemaining: 0,
    // Placeholder: nothing writes news yet, so the pre-fight news stage is skipped.
    preFightNews: [],
  };
}
