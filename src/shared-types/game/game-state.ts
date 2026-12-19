import type { LobbyPlayer } from "../communications/lobby-state";
import type { Fighter } from "../fighter/fighter";
import type { Employee } from "./employee";

export type WeekStage =
  | "new-week-setup"
  | "last-week-report"
  | "manager-options"
  | "pre-fight-news"
  | "fight-day"
  | "game-over";

export type GamePlayer = LobbyPlayer & { isReady: boolean };

export type PastFight = {
  weekNumber: number;
  fighters: Fighter[];
  winner: Fighter;
};

export type GameState = {
  hostId: string;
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
