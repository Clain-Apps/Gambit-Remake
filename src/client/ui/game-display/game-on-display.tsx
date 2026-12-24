import { FightShow } from "@/client/ui/in-game/fight-arena/fight-show";
import { LastWeekReport } from "@/client/ui/in-game/last-week-report";
import { PreFightNews } from "@/client/ui/in-game/pre-fight-news/pre-fight-news";
import { FinalTournament } from "@/client/ui/in-game/win-conditions/final-tournament/final-tournament";
import { VictoryAttemptCinematic } from "@/client/ui/in-game/win-conditions/victory-attempt-cinematic";
import { victoryDescriptions } from "@/client/ui/in-game/victory-descriptions";
import type { GameDisplayView } from "@/shared-types/game/game-display-view";
import styles from "./game-display.module.scss";
import { ManagerOptionsBoard } from "./manager-options-board";

// The current stage of the game, for the whole room. Only the manager options have a screen of their
// own so far. The other stages show what the phones show, without anything that is only for one player.
export function GameOnDisplay({
  view,
  onChooseAnotherGame,
}: {
  view: GameDisplayView;
  onChooseAnotherGame(): void;
}) {
  switch (view.weekStage) {
    case "manager-options":
      return <ManagerOptionsBoard board={view.board} />;
    case "last-week-report":
      return view.lastWeekFight && <LastWeekReport lastWeekFight={view.lastWeekFight} />;
    case "pre-fight-news":
      return (
        view.newspaper && <PreFightNews newspaper={view.newspaper} weekNumber={view.weekNumber} />
      );
    case "victory-attempt":
      return (
        view.victoryAttempt && (
          <div className={styles.phoneStage}>
            <VictoryAttemptCinematic victoryAttempt={view.victoryAttempt} />
          </div>
        )
      );
    case "final-tournament":
      return (
        view.finalTournament && (
          <div className={styles.phoneStage}>
            <FinalTournament tournament={view.finalTournament} weekNumber={view.weekNumber} />
          </div>
        )
      );
    case "fight-day":
      return (
        view.fight && (
          <div className={styles.phoneStage}>
            <FightShow
              label="Fight day"
              fight={view.fight}
              weekNumber={view.weekNumber}
              identities={view.fighters}
              isDecided={view.isDecided}
              describeSupport={() => ""}
            />
          </div>
        )
      );
    case "game-over":
      return (
        <section className={styles.message}>
          <h1>Game over</h1>
          <p>
            {view.victory === null
              ? "The game ended without a winner."
              : `${view.victory.playerName} won by ${victoryDescriptions[view.victory.kind]}.`}
          </p>
          <button type="button" onClick={onChooseAnotherGame}>
            Show another game
          </button>
        </section>
      );
    default:
      return (
        <p role="status" className={styles.message}>
          The managers are on their way.
        </p>
      );
  }
}
