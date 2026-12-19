import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { FightArena } from "./fight-arena";
import styles from "./in-game.module.scss";
import { LastWeekReport } from "./last-week-report";
import { ManagerInterface } from "./manager-interface/manager-interface";
import { PreFightNews } from "./pre-fight-news";

type InGameProperties = {
  gameView: PlayerGameView;
  playerId: string;
  onSetReady(isReady: boolean): void;
  onStopGame(): void;
  onReturnToLobby(): void;
};

export function InGame({
  gameView,
  playerId,
  onSetReady,
  onStopGame,
  onReturnToLobby,
}: InGameProperties) {
  const isGameOver = gameView.weekStage === "game-over";

  return (
    <section className={styles.inGame}>
      <div className={styles.weekHeader}>
        <af-heading level="1">Week {gameView.weekNumber}</af-heading>
        {gameView.isHost && !isGameOver && (
          <button type="button" onClick={onStopGame}>
            Stop game
          </button>
        )}
      </div>
      {isGameOver ? (
        <af-panel>
          <af-heading level="2">Game over</af-heading>
          <button type="button" data-emphasis="primary" onClick={onReturnToLobby}>
            Back to the lobby
          </button>
        </af-panel>
      ) : (
        <CurrentStage gameView={gameView} playerId={playerId} onSetReady={onSetReady} />
      )}
    </section>
  );
}

function CurrentStage({
  gameView,
  playerId,
  onSetReady,
}: Pick<InGameProperties, "gameView" | "playerId" | "onSetReady">) {
  const latestFight = gameView.pastFights.at(-1);

  switch (gameView.weekStage) {
    case "last-week-report":
      return latestFight && <LastWeekReport lastWeekFight={latestFight} />;
    case "manager-options":
      return <ManagerInterface gameView={gameView} playerId={playerId} onSetReady={onSetReady} />;
    case "pre-fight-news":
      return <PreFightNews preFightNews={gameView.preFightNews} />;
    case "fight-day":
      return latestFight && <FightArena fight={latestFight} />;
    default:
      return null;
  }
}
