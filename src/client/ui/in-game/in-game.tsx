import type { GameState } from "@/shared-types/game/game-state";
import { FightArena } from "./fight-arena/fight-arena";
import styles from "./in-game.module.scss";
import { LastWeekReport } from "./manager-interface/last-week-report/last-week-report";
import { ManagerInterface } from "./manager-interface/manager-interface";
import { PreFightNews } from "./pre-fight-news/pre-fight-news";

type InGameProperties = {
  gameState: GameState;
  playerId: string;
  onSetReady(isReady: boolean): void;
  onStopGame(): void;
  onReturnToLobby(): void;
};

export function InGame({
  gameState,
  playerId,
  onSetReady,
  onStopGame,
  onReturnToLobby,
}: InGameProperties) {
  const isGameOver = gameState.weekStage === "game-over";

  return (
    <section className={styles.inGame}>
      <div className={styles.weekHeader}>
        <af-heading level="1">Week {gameState.weekNumber}</af-heading>
        {gameState.hostId === playerId && !isGameOver && (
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
        <CurrentStage gameState={gameState} playerId={playerId} onSetReady={onSetReady} />
      )}
    </section>
  );
}

function CurrentStage({
  gameState,
  playerId,
  onSetReady,
}: Pick<InGameProperties, "gameState" | "playerId" | "onSetReady">) {
  const latestFight = gameState.pastFights.at(-1);

  switch (gameState.weekStage) {
    case "last-week-report":
      return latestFight && <LastWeekReport lastWeekFight={latestFight} />;
    case "manager-options":
      return <ManagerInterface gameState={gameState} playerId={playerId} onSetReady={onSetReady} />;
    case "pre-fight-news":
      return <PreFightNews preFightNews={gameState.preFightNews} />;
    case "fight-day":
      return latestFight && <FightArena fight={latestFight} />;
    default:
      return null;
  }
}
