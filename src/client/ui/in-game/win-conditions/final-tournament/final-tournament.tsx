import { FightShow } from "@/client/ui/in-game/fight-arena/fight-show";
import type { VenueName } from "@/client/ui/in-game/fight-arena/venues/fight-venues";
import type { FinalTournamentView, TournamentFighter } from "@/shared-types/game/win-conditions";
import { CinematicScreen } from "../cinematics/cinematic-screen";
import {
  createChampionCinematic,
  createTournamentOpening,
} from "../cinematics/create-tournament-cinematics";
import { describeRound, TournamentBracket } from "./tournament-bracket";

// A Domination Victory: the opening, then the board and a fight for every match, then the champion.
export function FinalTournament({
  tournament,
  venue,
}: {
  tournament: FinalTournamentView;
  venue: VenueName;
}) {
  const { moment, millisecondsSinceMomentStarted, matches, currentMatchIndex, fight } = tournament;
  const currentMatch = matches[currentMatchIndex];

  switch (moment) {
    case "opening":
      return (
        <CinematicScreen
          key="opening"
          cinematic={createTournamentOpening(tournament)}
          millisecondsSinceStart={millisecondsSinceMomentStarted}
        />
      );
    case "bracket":
      return <TournamentBracket matches={matches} currentMatchIndex={currentMatchIndex} />;
    case "fight": {
      const fighters = currentMatch.fighters.filter((fighter) => fighter !== null);
      return (
        fight && (
          <FightShow
            label={describeRound(currentMatch.round)}
            fight={fight}
            venue={venue}
            identities={fighters}
            describeSupport={(fighterId) => describeManager(fighters, fighterId)}
          />
        )
      );
    }
    case "champion": {
      const final = matches[matches.length - 1];
      const champion = final.fighters.find((fighter) => fighter?.id === final.winnerId);
      return (
        champion && (
          <CinematicScreen
            key="champion"
            cinematic={createChampionCinematic(champion)}
            millisecondsSinceStart={millisecondsSinceMomentStarted}
          />
        )
      );
    }
  }
}

function describeManager(fighters: TournamentFighter[], fighterId: string): string {
  const fighter = fighters.find(({ id }) => id === fighterId);
  return fighter === undefined ? "" : `Fights for ${fighter.manager.name}`;
}
