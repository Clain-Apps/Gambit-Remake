import type { Profession } from "./employee";
import type { FighterIdentity } from "./fighter";
import type { GamePause } from "./game-pause";
import type { GameResults } from "./game-results";
import type { Newspaper } from "./newspaper";
import type { FightPlayback, PastFight, Victory } from "./player-game-view";
import type { PortraitName } from "./portrait";
import type {
  FinalTournamentView,
  ManagerIdentity,
  VictoryAttemptPlayback,
} from "./win-conditions";

// Somebody looking for work, by what they do.
export type DisplayedJobSeeker = {
  id: string;
  portrait: PortraitName | null;
  role: Profession | "Fighter";
};

export type DisplayedManager = ManagerIdentity & { isReady: boolean };

export type ManagerOptionsBoard = {
  nextFight: FighterIdentity[];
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
  | { weekStage: "last-week-report"; lastWeekFight: PastFight | null }
  | { weekStage: "manager-options"; board: ManagerOptionsBoard }
  | { weekStage: "victory-attempt"; victoryAttempt: VictoryAttemptPlayback | null }
  | { weekStage: "final-tournament"; finalTournament: FinalTournamentView | null }
  | { weekStage: "pre-fight-news"; newspaper: Newspaper | null }
  | {
      weekStage: "fight-day";
      fight: FightPlayback | null;
      fighters: FighterIdentity[];
      isDecided: boolean;
    }
  | { weekStage: "game-over"; victory: Victory | null; results: GameResults }
);
