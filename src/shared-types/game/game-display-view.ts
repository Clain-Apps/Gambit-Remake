import type { CourtCasePlayback } from "./court-case";
import type { Profession } from "./employee";
import type { FighterIdentity, RankedFighter } from "./fighter";
import type { GamePause } from "./game-pause";
import type { GameResults } from "./game-results";
import type { Newspaper } from "./newspaper";
import type { FightPlayback, Victory } from "./player-game-view";
import type { AnyPortrait } from "./portrait";
import type {
  FinalTournamentView,
  ManagerIdentity,
  VictoryAttemptPlayback,
} from "./win-conditions";

// Somebody looking for work, by what they do.
export type DisplayedJobSeeker = {
  id: string;
  portrait: AnyPortrait | null;
  role: Profession | "Fighter";
};

export type DisplayedManager = ManagerIdentity & { isReady: boolean };

export type ManagerOptionsBoard = {
  nextFight: RankedFighter[];
  jobSeekers: DisplayedJobSeeker[];
  managers: DisplayedManager[];
  secondsRemaining: number;
};

// Everything the shared screen is sent: only what the whole room may see. Once the game is over, that
// is everything. Each stage has its own part,
// so nothing goes out before its time.
export type GameDisplayView = GameStageView & { pause: GamePause | null };

export type GameStageView = { weekNumber: number } & (
  | { weekStage: "managers-arriving" | "new-week-setup" }
  | { weekStage: "manager-options"; board: ManagerOptionsBoard }
  | { weekStage: "victory-attempt"; victoryAttempt: VictoryAttemptPlayback | null }
  | { weekStage: "court-case"; courtCase: CourtCasePlayback | null }
  | { weekStage: "final-tournament"; finalTournament: FinalTournamentView | null }
  | { weekStage: "pre-fight-news"; newspaper: Newspaper | null }
  | {
      weekStage: "fight-day";
      fight: FightPlayback | null;
      fighters: FighterIdentity[];
      managers: ManagerIdentity[];
      isDecided: boolean;
    }
  | { weekStage: "game-over"; victory: Victory | null; results: GameResults }
);
