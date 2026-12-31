import { FightShow } from "@/client/ui/in-game/fight-arena/fight-show";
import type { SoundChoice } from "@/client/ui/in-game/fight-arena/fight-sounds/sound-switch";
import type { FinalTournamentView } from "@/shared-types/game/win-conditions";
import { CinematicScreen } from "../cinematics/cinematic-screen";
import {
  createChampionCinematic,
  createTournamentOpening,
} from "../cinematics/create-tournament-cinematics";
import { describeRound, TournamentBracket } from "./tournament-bracket";

// A Domination Victory: the opening, then the board and a fight for every match, then the champion.
export function FinalTournament({
  tournament,
  weekNumber,
  soundChoice,
}: {
  tournament: FinalTournamentView;
  weekNumber: number;
  // Only on somebody's own phone.
  soundChoice?: SoundChoice;
}) {
  const { moment, millisecondsSinceMomentStarted, isPaused, matches, currentMatchIndex, fight } =
    tournament;
  const currentMatch = matches[currentMatchIndex];

  switch (moment) {
    case "opening":
      return (
        <CinematicScreen
          key="opening"
          cinematic={createTournamentOpening(tournament)}
          millisecondsSinceStart={millisecondsSinceMomentStarted}
          isPaused={isPaused}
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
            weekNumber={weekNumber}
            identities={fighters}
            managers={tournament.managers}
            soundChoice={soundChoice}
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
            isPaused={isPaused}
          />
        )
      );
    }
  }
}
