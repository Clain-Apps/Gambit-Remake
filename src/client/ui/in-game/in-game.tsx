import type { CommandAnswer, ManagerCommand } from "@/shared-types/game/manager-command";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { FightArena } from "./fight-arena/fight-arena";
import styles from "./in-game.module.scss";
import { LastWeekReport } from "./last-week-report";
import { ManagerInterface } from "./manager-interface/manager-interface";
import { ManagersArriving } from "./managers-arriving";
import { PostGameResults } from "./post-game-results/post-game-results";
import { PreFightNews } from "./pre-fight-news/pre-fight-news";
import { FinalTournament } from "./win-conditions/final-tournament/final-tournament";
import { VictoryAttemptCinematic } from "./win-conditions/victory-attempt-cinematic";

type InGameProperties = {
  gameView: PlayerGameView;
  isConnected: boolean;
  onArrive(): void;
  onSetReady(isReady: boolean): void;
  onSendCommand(command: ManagerCommand): Promise<CommandAnswer>;
  onStopGame(): void;
  onReturnToLobby(): void;
};

export function InGame({
  gameView,
  isConnected,
  onArrive,
  onSetReady,
  onSendCommand,
  onStopGame,
  onReturnToLobby,
}: InGameProperties) {
  // The office has its own place for this, in its status strip.
  const showsStopButton =
    gameView.isHost && !["game-over", "manager-options"].includes(gameView.weekStage);

  function stopGame(): void {
    if (window.confirm("Stop the game for everybody?")) onStopGame();
  }

  return (
    <section className={styles.inGame}>
      <header className={styles.topBar}>
        <h1 className="visually-hidden">
          Gambit{gameView.weekNumber > 0 && `, week ${gameView.weekNumber}`}
        </h1>
        {showsStopButton && (
          <button type="button" className={styles.stopButton} onClick={stopGame}>
            Stop game
          </button>
        )}
      </header>
      <p className={styles.turnUpright}>Turn your phone upright to play</p>
      {!isConnected && (
        <p role="alert" className={styles.connectionAlert}>
          Disconnected, reconnecting. Your place is kept.
        </p>
      )}
      {gameView.results !== null ? (
        <PostGameResults
          victory={gameView.victory}
          results={gameView.results}
          weekNumber={gameView.weekNumber}
          playerId={gameView.playerId}
          onReturnToLobby={onReturnToLobby}
        />
      ) : (
        <CurrentStage
          gameView={gameView}
          isConnected={isConnected}
          onArrive={onArrive}
          onSetReady={onSetReady}
          onSendCommand={onSendCommand}
          onStopGame={stopGame}
        />
      )}
    </section>
  );
}

function CurrentStage({
  gameView,
  isConnected,
  onArrive,
  onSetReady,
  onSendCommand,
  onStopGame,
}: Pick<
  InGameProperties,
  "gameView" | "isConnected" | "onArrive" | "onSetReady" | "onSendCommand" | "onStopGame"
>) {
  const latestFight = gameView.pastFights.at(-1);

  switch (gameView.weekStage) {
    case "managers-arriving":
      return <ManagersArriving gameView={gameView} isConnected={isConnected} onArrive={onArrive} />;
    case "last-week-report":
      return latestFight && <LastWeekReport lastWeekFight={latestFight} />;
    case "manager-options":
      return (
        <ManagerInterface
          gameView={gameView}
          onSetReady={onSetReady}
          onSendCommand={onSendCommand}
          onStopGame={onStopGame}
        />
      );
    case "victory-attempt":
      return (
        gameView.victoryAttempt && (
          <VictoryAttemptCinematic victoryAttempt={gameView.victoryAttempt} />
        )
      );
    case "final-tournament":
      return (
        gameView.finalTournament && (
          <FinalTournament tournament={gameView.finalTournament} weekNumber={gameView.weekNumber} />
        )
      );
    case "pre-fight-news":
      return (
        gameView.newspaper && (
          <PreFightNews newspaper={gameView.newspaper} weekNumber={gameView.weekNumber} />
        )
      );
    case "fight-day":
      return gameView.fight && <FightArena fight={gameView.fight} gameView={gameView} />;
    default:
      return null;
  }
}
