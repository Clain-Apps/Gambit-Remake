import { stopBeingGameDisplay } from "@/client/server-communications/remembered-display";
import { useDisplayConnection } from "@/client/server-communications/use-display-connection";
import { GamePicture } from "@/client/ui/game-picture";
import { ChooseGameToWatch } from "./choose-game-to-watch";
import { displayBackgroundPicture } from "./display-pictures";
import styles from "./game-display.module.scss";
import { GameOnDisplay } from "./game-on-display";

// A screen the whole room watches, such as a television. It is not a player.
export function GameDisplay() {
  const connection = useDisplayConnection();

  return (
    <div className={styles.gameDisplay}>
      <GamePicture image={displayBackgroundPicture} className={styles.background} />
      <DisplayContents {...connection} />
      {!connection.isConnected && connection.gamesToWatch !== undefined && (
        <p role="alert" className={styles.reconnecting}>
          Reconnecting…
        </p>
      )}
    </div>
  );
}

function DisplayContents({
  gamesToWatch,
  watchedGameId,
  gameDisplayView,
  watchGame,
}: ReturnType<typeof useDisplayConnection>) {
  if (gamesToWatch === undefined) {
    return (
      <p role="status" className={styles.message}>
        Connecting…
      </p>
    );
  }
  if (gameDisplayView !== null) {
    return <GameOnDisplay view={gameDisplayView} onChooseAnotherGame={() => watchGame(null)} />;
  }

  // A game that was called off is no longer in the list, so the choice comes back.
  const watchedGame = gamesToWatch.find(({ id }) => id === watchedGameId);
  if (watchedGame === undefined) {
    return (
      <ChooseGameToWatch
        gamesToWatch={gamesToWatch}
        onChoose={watchGame}
        onLeave={stopBeingGameDisplay}
      />
    );
  }
  return (
    <section className={styles.message}>
      <h1>Waiting for the game to start</h1>
      <p>{watchedGame.playerNames.join(", ")}</p>
      <button type="button" onClick={() => watchGame(null)}>
        Show another game
      </button>
    </section>
  );
}
