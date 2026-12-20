import type { CommandAnswer, ManagerCommand } from "@/shared-types/game/manager-command";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { FightArena } from "./fight-arena";
import { GameOver } from "./game-over";
import styles from "./in-game.module.scss";
import { LastWeekReport } from "./last-week-report";
import { ManagerInterface } from "./manager-interface/manager-interface";
import { PreFightNews } from "./pre-fight-news";

type InGameProperties = {
  gameView: PlayerGameView;
  isConnected: boolean;
  onSetReady(isReady: boolean): void;
  onSendCommand(command: ManagerCommand): Promise<CommandAnswer>;
  onStopGame(): void;
  onReturnToLobby(): void;
};

export function InGame({
  gameView,
  isConnected,
  onSetReady,
  onSendCommand,
  onStopGame,
  onReturnToLobby,
}: InGameProperties) {
  const isGameOver = gameView.weekStage === "game-over";

  return (
    <section className={styles.inGame}>
      <header className={styles.weekHeader}>
        <h1 className={styles.weekTitle}>
          <span className={styles.gameName}>Gambit</span> Week {gameView.weekNumber}
        </h1>
        {gameView.isHost && !isGameOver && (
          <button type="button" className={styles.stopButton} onClick={onStopGame}>
            Stop game
          </button>
        )}
      </header>
      {!isConnected && (
        <p role="alert" className={styles.connectionAlert}>
          Disconnected, reconnecting. Your place is kept.
        </p>
      )}
      {isGameOver ? (
        <GameOver gameView={gameView} onReturnToLobby={onReturnToLobby} />
      ) : (
        <CurrentStage gameView={gameView} onSetReady={onSetReady} onSendCommand={onSendCommand} />
      )}
    </section>
  );
}

function CurrentStage({
  gameView,
  onSetReady,
  onSendCommand,
}: Pick<InGameProperties, "gameView" | "onSetReady" | "onSendCommand">) {
  const latestFight = gameView.pastFights.at(-1);

  switch (gameView.weekStage) {
    case "last-week-report":
      return latestFight && <LastWeekReport lastWeekFight={latestFight} />;
    case "manager-options":
      return (
        <ManagerInterface
          gameView={gameView}
          onSetReady={onSetReady}
          onSendCommand={onSendCommand}
        />
      );
    case "pre-fight-news":
      return <PreFightNews preFightNews={gameView.preFightNews} />;
    case "fight-day":
      return latestFight && <FightArena fight={latestFight} gameView={gameView} />;
    default:
      return null;
  }
}
