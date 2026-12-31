import { CourtCaseScreen } from "@/client/ui/in-game/court-case/court-case-screen";
import { FightShow } from "@/client/ui/in-game/fight-arena/fight-show";
import { PostGameResults } from "@/client/ui/in-game/post-game-results/post-game-results";
import { PreFightNews } from "@/client/ui/in-game/pre-fight-news/pre-fight-news";
import { FinalTournament } from "@/client/ui/in-game/win-conditions/final-tournament/final-tournament";
import { VictoryAttemptCinematic } from "@/client/ui/in-game/win-conditions/victory-attempt-cinematic";
import type { GameDisplayView } from "@/shared-types/game/game-display-view";
import styles from "./game-display.module.scss";
import { ManagerOptionsBoard } from "./manager-options-board";

// The current stage of the game, for the whole room. Only the manager options have a screen of their
// own. The other stages show what the phones show, laid out for a wide screen, and without anything that
// is only for one player.
export function GameOnDisplay({
  view,
  onReturnToLobby,
}: {
  view: GameDisplayView;
  onReturnToLobby(): void;
}) {
  switch (view.weekStage) {
    case "manager-options":
      return <ManagerOptionsBoard board={view.board} />;
    case "pre-fight-news":
      return (
        view.newspaper && (
          <div className={styles.stage}>
            <PreFightNews newspaper={view.newspaper} weekNumber={view.weekNumber} />
          </div>
        )
      );
    case "victory-attempt":
      return (
        view.victoryAttempt && (
          <div className={styles.stage}>
            <VictoryAttemptCinematic victoryAttempt={view.victoryAttempt} />
          </div>
        )
      );
    case "court-case":
      return (
        view.courtCase && (
          <div className={styles.stage}>
            <CourtCaseScreen courtCase={view.courtCase} />
          </div>
        )
      );
    case "final-tournament":
      return (
        view.finalTournament && (
          <div className={styles.stage}>
            <FinalTournament tournament={view.finalTournament} weekNumber={view.weekNumber} />
          </div>
        )
      );
    case "fight-day":
      return (
        view.fight && (
          <div className={styles.stage}>
            <FightShow
              label="Fight day"
              fight={view.fight}
              weekNumber={view.weekNumber}
              identities={view.fighters}
              managers={view.managers}
              isDecided={view.isDecided}
            />
          </div>
        )
      );
    case "game-over":
      return (
        <div className={styles.stage}>
          <PostGameResults
            victory={view.victory}
            results={view.results}
            weekNumber={view.weekNumber}
            isLandscape
            onReturnToLobby={onReturnToLobby}
          />
        </div>
      );
    default:
      return (
        <p role="status" className={styles.message}>
          The managers are on their way.
        </p>
      );
  }
}
