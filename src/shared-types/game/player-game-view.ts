import type { Player } from "../player";
import type { FighterIdentity } from "./fighter";
import type { Bet } from "./manager-command";
import type { ManagerOffice } from "./manager-office";

export type WeekStage =
  | "new-week-setup"
  | "last-week-report"
  | "manager-options"
  | "pre-fight-news"
  | "fight-day"
  | "game-over";

export type GamePlayer = Player & { isReady: boolean; hasGivenUp: boolean };

export type PastFight = {
  weekNumber: number;
  fighters: FighterIdentity[];
  // Null when the fight was a draw.
  winner: FighterIdentity | null;
};

export type NewsItem = {
  id: string;
  headline: string;
  message: string;
};

export type RevealedBet = Bet & { playerId: string };

export type Victory = {
  kind: "wealth" | "sinister" | "default";
  playerId: string;
  playerName: string;
};

// Everything one player is allowed to see. The server's full game state never leaves the server.
export type PlayerGameView = {
  playerId: string;
  isHost: boolean;
  players: GamePlayer[];
  pastFights: PastFight[];
  weekNumber: number;
  maximumWeekNumber: number;
  weekStage: WeekStage;
  weekFighters: FighterIdentity[];
  managerOptionsSecondsRemaining: number;
  // Empty until the pre-fight news stage.
  preFightNews: NewsItem[];
  // Empty until fight day.
  revealedBets: RevealedBet[];
  victory: Victory | null;
  office: ManagerOffice;
};
