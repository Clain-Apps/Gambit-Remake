import type {
  TournamentFighter,
  TournamentMatch,
  TournamentRound,
} from "@/shared-types/game/win-conditions";

// Who meets whom first, by place on the list of best records. These are the original game's.
const quarterFinalPairs = [
  [7, 3],
  [5, 1],
  [6, 2],
  [4, 0],
];

export function createTournamentBracket(fighters: TournamentFighter[]): TournamentMatch[] {
  return [
    ...quarterFinalPairs.map(([one, other]): TournamentMatch => ({
      round: "quarter-final",
      fighters: [fighters[one] ?? null, fighters[other] ?? null],
      winnerId: null,
    })),
    createUndecidedMatch("semi-final"),
    createUndecidedMatch("semi-final"),
    createUndecidedMatch("final"),
  ];
}

function createUndecidedMatch(round: TournamentRound): TournamentMatch {
  return { round, fighters: [null, null], winnerId: null };
}

// Records who won a match, and puts them into the match they go on to.
export function advanceWinner(
  matches: TournamentMatch[],
  matchIndex: number,
  winner: TournamentFighter,
): void {
  matches[matchIndex].winnerId = winner.id;
  const nextMatch = matches[quarterFinalPairs.length + Math.floor(matchIndex / 2)];
  if (nextMatch !== undefined) nextMatch.fighters[matchIndex % 2] = winner;
}
