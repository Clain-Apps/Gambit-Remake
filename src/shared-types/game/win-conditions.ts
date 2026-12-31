import type { FighterIdentity } from "./fighter";
import type { FightPlayback } from "./player-game-view";
import type { PortraitName } from "./portrait";

export type ManagerIdentity = { id: string; name: string; portrait: PortraitName | null };

// Everybody knows about it for some weeks before it is decided.
export type AnnouncedVictoryAttempt = {
  id: string;
  kind: "wealth" | "sinister" | "domination";
  manager: ManagerIdentity;
  // It is decided before this week's fight.
  decisionWeek: number;
};

// One manager's attempt to win outright. Everybody watches the same scene, so it holds nothing about
// anybody's staff, money or strength.
export type VictoryAttempt = {
  id: string;
  kind: "wealth" | "sinister";
  caller: ManagerIdentity;
  // Everybody still in the running against them.
  rivals: ManagerIdentity[];
  isSuccessful: boolean;
};

export type VictoryAttemptPlayback = VictoryAttempt & {
  startedAtServerTime: number;
  millisecondsSinceStart: number;
  isPaused: boolean;
};

// Whoever manages the champion wins the game, so everybody learns who manages whom.
export type TournamentFighter = FighterIdentity & { manager: ManagerIdentity };

export type TournamentRound = "quarter-final" | "semi-final" | "final";

export type TournamentMatch = {
  round: TournamentRound;
  // Null until an earlier match has decided who it is, or for good when there were too few fighters.
  fighters: [TournamentFighter | null, TournamentFighter | null];
  // Null until everybody has watched the fight.
  winnerId: string | null;
};

export type TournamentMoment = "opening" | "bracket" | "fight" | "champion";

export type FinalTournamentView = {
  // Who paid for it.
  host: ManagerIdentity;
  // Everybody, who all watch from the crowd.
  managers: ManagerIdentity[];
  moment: TournamentMoment;
  momentStartedAtServerTime: number;
  millisecondsSinceMomentStarted: number;
  isPaused: boolean;
  // The four quarter finals, the two semi finals and the final, in the order they are fought.
  matches: TournamentMatch[];
  // The match that is next, or being fought.
  currentMatchIndex: number;
  // Null except while a match is being fought.
  fight: FightPlayback | null;
};
