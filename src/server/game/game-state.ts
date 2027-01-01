import type { ActivityEntry } from "@/shared-types/game/activity";
import type { CourtCase } from "@/shared-types/game/court-case";
import type { Contract, RequestedContract } from "@/shared-types/game/contract";
import type {
  Employee,
  JobSeeker,
  PersonalOffer,
  Professional,
} from "@/shared-types/game/employee";
import type { FightRecording } from "@/shared-types/game/fight-recording";
import type { FighterFacts } from "@/shared-types/game/fighter";
import type { ManagerRecord } from "@/shared-types/game/game-results";
import type { FighterLook } from "@/shared-types/game/fighter-look";
import type { GameMode } from "@/shared-types/game/game-mode";
import type { Bet } from "@/shared-types/game/manager-command";
import type { Evidence, Loan, RivalFacts } from "@/shared-types/game/manager-office";
import type { Order } from "@/shared-types/game/order";
import type { PortraitName } from "@/shared-types/game/portrait";
import type {
  FighterNewsEvent,
  FightNewsEvent,
  ManagerNewsEvent,
  Newspaper,
} from "@/shared-types/game/newspaper";
import type { PastFight, Victory, WeekStage } from "@/shared-types/game/player-game-view";
import type {
  AnnouncedVictoryAttempt,
  ManagerIdentity,
  TournamentMatch,
  TournamentMoment,
  VictoryAttempt,
} from "@/shared-types/game/win-conditions";
import type { Player } from "@/shared-types/player";

// What has happened to a fighter this week.
export type FighterCondition = {
  isInjured: boolean;
  // Injured by an assault this week, which shows in the fight as more than bruises.
  wasAssaulted: boolean;
  isDoped: boolean;
  isSick: boolean;
  isHallucinating: boolean;
  isTakingADive: boolean;
  totalGuardSkill: number;
  watchers: Watcher[];
};

// A private agent watching a fighter or a manager this week, and who sent them.
export type Watcher = { managerId: string; agentId: string };

export type Fighter = {
  id: string;
  name: string;
  portrait: FighterLook;
  strength: number;
  fitness: number;
  intelligence: number;
  aggression: number;
  skill: number;
  numberOfFights: number;
  numberOfWins: number;
  publicity: number;
  // The last week they keep all of it, unless they are promoted again.
  publicityFadesAfterWeek: number;
  trainingProgress: number;
  // From 0 to 100, and it lasts for weeks: see training-rules.ts.
  exhaustion: number;
  // The last week of an injury, from an assault, training or a fight.
  injuredUntilWeek: number;
  isDead: boolean;
  managerId: string | null;
  contract: Contract | null;
  requestedContract: RequestedContract | null;
  condition: FighterCondition;
};

export type UpcomingFight = { weekNumber: number; fighterCount: number; fighters: Fighter[] };

export type Manager = Player & {
  portrait: PortraitName | null;
  hasArrived: boolean;
  isReady: boolean;
  hasGivenUp: boolean;
  money: number;
  actionPoints: number;
  isInJail: boolean;
  // Weeks of the sentence still to serve after the current week.
  furtherWeeksInJail: number;
  bet: Bet | null;
  employees: Employee[];
  // Anybody whose contract with this manager ran out. They may come back.
  formerEmployeeIds: Set<string>;
  personalOffers: PersonalOffer[];
  // Fighters this manager has heard of, by fighter id, with what they learned about each.
  fighterFacts: Map<string, FighterFacts>;
  // What this manager learned about each rival, by manager id.
  rivalFacts: Map<string, RivalFacts>;
  evidence: Evidence[];
  loan: Loan | null;
  record: ManagerRecord;
  activity: ActivityEntry[];
  watchers: Watcher[];
  // Commands already carried out, so that sending one twice changes nothing.
  carriedOutRequestIds: Set<string>;
};

// Waiting for its trial at the end of a week.
export type Lawsuit = {
  id: string;
  prosecutorId: string;
  accusedId: string;
  trialWeek: number;
  evidence: Evidence[];
};

export type ManagerOrder = Order & { managerId: string };

export type FighterNews = { event: FighterNewsEvent; fighterId: string };
export type ManagerNews = { event: ManagerNewsEvent; headline: string; message: string };
export type FightNews = { event: FightNewsEvent; headline: string; message: string };

// Times such as startsAt are the game's own, from game-clock.ts.
export type FightOnShow = { recording: FightRecording; startsAt: number };

export type VictoryAttemptOnShow = { attempt: VictoryAttempt; startedAt: number };

export type CourtCaseOnShow = { courtCase: CourtCase; startedAt: number };

export type FinalTournament = {
  host: ManagerIdentity;
  matches: TournamentMatch[];
  currentMatchIndex: number;
  moment: TournamentMoment;
  momentStartedAt: number;
  // Only while a match is being fought.
  fight: FightOnShow | null;
};

// A player the game is waiting for, and which of the others want to go on without them.
export type PlayerBeingWaitedFor = { id: string; votersToDrop: Set<string> };

// The full truth of one game, including anything players must not see.
export type GameState = {
  gameMode: GameMode;
  // Nobody was there to beat from the start, so being the last one left wins nothing.
  hasStartedAlone: boolean;
  // Read it through game-clock.ts. pausedAt is null while the game goes on.
  clock: { pausedAt: number | null; millisecondsPaused: number };
  disconnectedPlayers: PlayerBeingWaitedFor[];
  managers: Manager[];
  fighters: Fighter[];
  // Professionals nobody employs and who are not looking for work this week.
  professionals: Professional[];
  jobSeekers: JobSeeker[];
  pastFights: PastFight[];
  weekNumber: number;
  weekStage: WeekStage;
  weekFighters: Fighter[];
  lastWeekFighters: Fighter[];
  // The fights after this week's, the next one first.
  upcomingFights: UpcomingFight[];
  // Only during fight day. It was decided in full before it started.
  fight: FightOnShow | null;
  managerOptionsSecondsRemaining: number;
  // This week's orders from every manager, in the order they were accepted.
  orders: ManagerOrder[];
  lawsuits: Lawsuit[];
  courtCaseOnShow: CourtCaseOnShow | null;
  // Everything that made the news this week, in the order it happened.
  preFightNews: (FighterNews | ManagerNews | FightNews)[];
  // The newspaper everybody is reading.
  newspaperOnShow: Newspaper | null;
  // Public, and not decided yet.
  announcedVictoryAttempts: AnnouncedVictoryAttempt[];
  // This week's attempts to win, decided but not yet shown. Nobody hears of the outcome before the end
  // of its cinematic.
  victoryAttempts: VictoryAttempt[];
  victoryAttemptOnShow: VictoryAttemptOnShow | null;
  // Who paid for the final tournament that is held this week.
  tournamentHost: ManagerIdentity | null;
  finalTournament: FinalTournament | null;
  victory: Victory | null;
};
