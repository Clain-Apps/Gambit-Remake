import type { Player } from "../player";
import type { Employee } from "./employee";
import type { Fighter } from "./fighter";

export type WeekStage =
  | "new-week-setup"
  | "last-week-report"
  | "manager-options"
  | "pre-fight-news"
  | "fight-day"
  | "game-over";

export type GamePlayer = Player & { isReady: boolean };

export type PastFight = {
  weekNumber: number;
  fighters: Fighter[];
  winner: Fighter;
};

// Everything one player is allowed to see. The server's full game state never leaves the server.
export type PlayerGameView = {
  isHost: boolean;
  players: GamePlayer[];
  fighters: Fighter[];
  employees: Employee[];
  pastFights: PastFight[];
  weekNumber: number;
  weekStage: WeekStage;
  weekFighters: Fighter[];
  managerOptionsSecondsRemaining: number;
  preFightNews: string[];
};
