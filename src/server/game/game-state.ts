import type { Employee } from "@/shared-types/game/employee";
import type { Fighter } from "@/shared-types/game/fighter";
import type { GamePlayer, PastFight, WeekStage } from "@/shared-types/game/player-game-view";

// The full truth of one game, including anything players must not see.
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
