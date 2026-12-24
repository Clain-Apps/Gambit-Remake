import { tournamentFighterCount } from "@/shared-game-rules/ability-definitions";
import type { TournamentFighter } from "@/shared-types/game/win-conditions";
import { findManager } from "../find-in-game";
import type { Fighter, GameState } from "../game-state";
import { identifyManager } from "../identify-manager";
import { identifyFighter } from "../identify-people";

type Candidate = { fighter: Fighter; tournamentFighter: TournamentFighter };

// Everybody under contract to a manager who can still win.
export function listTournamentCandidates(gameState: GameState): Candidate[] {
  return gameState.fighters.flatMap((fighter) => {
    const manager = findManager(gameState, fighter.managerId);
    if (fighter.isDead || manager === undefined || manager.hasGivenUp) return [];
    return [
      {
        fighter,
        tournamentFighter: { ...identifyFighter(fighter), manager: identifyManager(manager) },
      },
    ];
  });
}

// The best records first. There can be fewer than the bracket holds when some died this week.
export function chooseTournamentFighters(gameState: GameState): TournamentFighter[] {
  return listTournamentCandidates(gameState)
    .toSorted((one, other) => calculateWinRate(other.fighter) - calculateWinRate(one.fighter))
    .slice(0, tournamentFighterCount)
    .map(({ tournamentFighter }) => tournamentFighter);
}

function calculateWinRate({ numberOfFights, numberOfWins }: Fighter): number {
  return numberOfFights === 0 ? 0 : numberOfWins / numberOfFights;
}
