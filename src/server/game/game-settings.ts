import { loadGameTimingConfig } from "@/configuration";

// Placeholder values. The stage lengths are shorter than the original game's.
export const gameSettings = {
  // How long the first week waits for a manager whose browser is still downloading pictures.
  maximumArrivalSeconds: 20,
  // How long a game that everybody has left waits for one of them to rejoin.
  abandonedGameSeconds: 600,
  // 120 (2 minutes) unless MANAGER_OPTIONS_SECONDS says otherwise, which is meant for unhurried playtests.
  managerOptionsSeconds: loadGameTimingConfig().MANAGER_OPTIONS_SECONDS,
  // How long each newspaper in the pre-fight news is up.
  newspaperSeconds: 5,
  secondsPerFurtherReport: 2,
  // Between everybody arriving at the arena and the first bell.
  // Long enough for a slow phone far away to receive the whole fight before it starts.
  fightCountdownSeconds: 5,
  // The original game's. A fight that lasts longer is a draw.
  maximumFightSeconds: 120,
  maximumBattleRoyaleSeconds: 180,
  // How long the result stays up once the fight is over.
  fightResultSeconds: 4,
  // How long the final tournament's board is up before each fight, and each result after it.
  tournamentBracketSeconds: 5,
  tournamentFightResultSeconds: 3,

  // The values below are the original game's.
  fighterCount: 20,
  fightsOfHistoryPerFighter: 3,
  professionalCount: 40,
  startingMoney: 750,
  managerActionPoints: 3,
  // For two players. Each further player adds one of each.
  professionalJobSeekersPerWeek: 3,
  fighterJobSeekersPerWeek: 2,
};
