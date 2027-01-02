import { useEffect } from "react";
import { leaveSoundToGameDisplay } from "@/client/ui/sound-volume";
import type { CommandAnswer, ManagerCommand } from "@/shared-types/game/manager-command";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { CourtCaseScreen } from "./court-case/court-case-screen";
import { DisconnectedPlayerModal } from "./disconnected-player-modal/disconnected-player-modal";
import { FightArena } from "./fight-arena/fight-arena";
import styles from "./in-game.module.scss";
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
  onVoteToDropPlayer(playerId: string, isInFavour: boolean): void;
  onReturnToLobby(): void;
};

export function InGame({
  gameView,
  isConnected,
  onArrive,
  onSetReady,
  onSendCommand,
  onVoteToDropPlayer,
  onReturnToLobby,
}: InGameProperties) {
  const { isOnGameDisplay } = gameView;
  useEffect(() => {
    leaveSoundToGameDisplay(isOnGameDisplay);
    return () => leaveSoundToGameDisplay(false);
  }, [isOnGameDisplay]);

  // The one stage that is laid out for a phone on its side as well.
  const isWatchingFight = gameView.weekStage === "fight-day" && gameView.results === null;

  return (
    <section className={styles.inGame} data-watching-fight={isWatchingFight || undefined}>
      <h1 className="visually-hidden">
        Gambit{gameView.weekNumber > 0 && `, week ${gameView.weekNumber}`}
      </h1>
      {!isWatchingFight && <p className={styles.turnUpright}>Turn your phone upright to play</p>}
      {!isConnected && (
        <p role="alert" className={styles.connectionAlert}>
          Disconnected, reconnecting. Your place is kept.
        </p>
      )}
      {gameView.pause !== null && (
        <DisconnectedPlayerModal
          pause={gameView.pause}
          playerId={gameView.playerId}
          onVoteToDropPlayer={onVoteToDropPlayer}
        />
      )}
      <div className={styles.stage} inert={gameView.pause !== null}>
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
          />
        )}
      </div>
    </section>
  );
}

function CurrentStage({
  gameView,
  isConnected,
  onArrive,
  onSetReady,
  onSendCommand,
}: Pick<
  InGameProperties,
  "gameView" | "isConnected" | "onArrive" | "onSetReady" | "onSendCommand"
>) {
  switch (gameView.weekStage) {
    case "managers-arriving":
      return <ManagersArriving gameView={gameView} isConnected={isConnected} onArrive={onArrive} />;
    case "manager-options":
      return (
        <ManagerInterface
          gameView={gameView}
          onSetReady={onSetReady}
          onSendCommand={onSendCommand}
        />
      );
    case "victory-attempt":
      return (
        gameView.victoryAttempt && (
          <VictoryAttemptCinematic victoryAttempt={gameView.victoryAttempt} />
        )
      );
    case "court-case":
      return gameView.courtCase && <CourtCaseScreen courtCase={gameView.courtCase} />;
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
