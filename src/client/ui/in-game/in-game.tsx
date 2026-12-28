import { useEffect, useState } from "react";
import { setInterfaceSoundsOn } from "@/client/ui/interface-sounds/interface-sounds";
import type { CommandAnswer, ManagerCommand } from "@/shared-types/game/manager-command";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { CourtCaseScreen } from "./court-case/court-case-screen";
import { DisconnectedPlayerModal } from "./disconnected-player-modal/disconnected-player-modal";
import { FightArena } from "./fight-arena/fight-arena";
import type { SoundChoice } from "./fight-arena/fight-sounds/sound-switch";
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
  // Undefined until this player has chosen. Until then a game display plays the fights for everybody.
  const [chosenSoundOn, setChosenSoundOn] = useState<boolean>();
  const soundChoice: SoundChoice = {
    isSoundOn: chosenSoundOn ?? !gameView.isOnGameDisplay,
    onSetSoundOn: setChosenSoundOn,
  };

  // Turning the sound off in a game turns off everything in it.
  const isSilenced = chosenSoundOn === false;
  useEffect(() => {
    setInterfaceSoundsOn(!isSilenced);
    return () => setInterfaceSoundsOn(true);
  }, [isSilenced]);

  return (
    <section className={styles.inGame}>
      <h1 className="visually-hidden">
        Gambit{gameView.weekNumber > 0 && `, week ${gameView.weekNumber}`}
      </h1>
      <p className={styles.turnUpright}>Turn your phone upright to play</p>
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
          soundChoice={soundChoice}
          onArrive={onArrive}
          onSetReady={onSetReady}
          onSendCommand={onSendCommand}
        />
      )}
    </section>
  );
}

function CurrentStage({
  gameView,
  isConnected,
  soundChoice,
  onArrive,
  onSetReady,
  onSendCommand,
}: Pick<
  InGameProperties,
  "gameView" | "isConnected" | "onArrive" | "onSetReady" | "onSendCommand"
> & { soundChoice: SoundChoice }) {
  switch (gameView.weekStage) {
    case "managers-arriving":
      return <ManagersArriving gameView={gameView} isConnected={isConnected} onArrive={onArrive} />;
    case "manager-options":
      return (
        <ManagerInterface
          gameView={gameView}
          isSoundOn={soundChoice.isSoundOn}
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
          <FinalTournament
            tournament={gameView.finalTournament}
            weekNumber={gameView.weekNumber}
            soundChoice={soundChoice}
          />
        )
      );
    case "pre-fight-news":
      return (
        gameView.newspaper && (
          <PreFightNews newspaper={gameView.newspaper} weekNumber={gameView.weekNumber} />
        )
      );
    case "fight-day":
      return (
        gameView.fight && (
          <FightArena fight={gameView.fight} gameView={gameView} soundChoice={soundChoice} />
        )
      );
    default:
      return null;
  }
}
