import type { Player } from "../player";
import type { CourtCasePlayback } from "./court-case";
import type { FightRecording } from "./fight-recording";
import type { FighterIdentity, RankedFighter } from "./fighter";
import type { GameMode } from "./game-mode";
import type { GamePause } from "./game-pause";
import type { GameResults } from "./game-results";
import type { Bet } from "./manager-command";
import type { ManagerOffice } from "./manager-office";
import type { Newspaper } from "./newspaper";
import type { PortraitName } from "./portrait";
import type {
  AnnouncedVictoryAttempt,
  FinalTournamentView,
  VictoryAttemptPlayback,
} from "./win-conditions";

export type WeekStage =
  // Before the first week, while browsers download the pictures the game needs.
  | "managers-arriving"
  | "new-week-setup"
  | "manager-options"
  // Only in a week when a lawsuit is due: after the fight, before the next week.
  | "court-case"
  // Only in a week when somebody tries to win: these come before the news.
  | "victory-attempt"
  | "final-tournament"
  | "pre-fight-news"
  | "fight-day"
  | "game-over";

export type GamePlayer = Player & {
  portrait: PortraitName | null;
  // Their browser has everything it needs to start.
  hasArrived: boolean;
  isReady: boolean;
  hasGivenUp: boolean;
};

export type PastFight = {
  weekNumber: number;
  fighters: FighterIdentity[];
  // Null when the fight was a draw.
  winner: FighterIdentity | null;
};

export type ScheduledFight = { weekNumber: number; fighters: RankedFighter[] };

export type RevealedBet = Bet & { playerId: string };

export type Victory = {
  kind: "wealth" | "sinister" | "domination" | "default";
  playerId: string;
  playerName: string;
};

// The fight as it is being shown. Below zero is the countdown. Each screen works out how the server's
// clock differs from its own, and times the fight from startedAtServerTime, so that all of them are at
// the same moment however long the message took. millisecondsSinceStart is for the moment it was sent,
// for a screen that has not measured the difference yet, and for a paused game.
export type FightPlayback = {
  recording: FightRecording;
  startedAtServerTime: number;
  millisecondsSinceStart: number;
  isPaused: boolean;
};

// Everything one player is allowed to see. The server's full game state never leaves the server.
export type PlayerGameView = {
  playerId: string;
  gameMode: GameMode;
  // A shared screen shows this game, so phones leave the sounds to it.
  isOnGameDisplay: boolean;
  // Null while the game goes on.
  pause: GamePause | null;
  players: GamePlayer[];
  pastFights: PastFight[];
  weekNumber: number;
  weekStage: WeekStage;
  weekFighters: RankedFighter[];
  // The fights after this week's, the next one first.
  upcomingFights: ScheduledFight[];
  managerOptionsSecondsRemaining: number;
  // Not decided yet.
  announcedVictoryAttempts: AnnouncedVictoryAttempt[];
  // Null except while everybody watches an attempt to win.
  victoryAttempt: VictoryAttemptPlayback | null;
  // Null except while everybody watches a lawsuit being tried.
  courtCase: CourtCasePlayback | null;
  // Null except during the final tournament.
  finalTournament: FinalTournamentView | null;
  // Null except during the pre-fight news: the one that everybody is reading.
  newspaper: Newspaper | null;
  // Null except on fight day.
  fight: FightPlayback | null;
  // Empty until fight day.
  revealedBets: RevealedBet[];
  victory: Victory | null;
  // Null until the game is over.
  results: GameResults | null;
  office: ManagerOffice;
};
