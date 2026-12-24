import {
  useDisplayConnection,
  type DisplayConnection,
} from "@/client/server-communications/use-display-connection";
import { GamePicture } from "@/client/ui/game-picture";
import { DisconnectedPlayerModal } from "@/client/ui/in-game/disconnected-player-modal/disconnected-player-modal";
import { displayBackgroundPicture } from "./display-pictures";
import styles from "./game-display.module.scss";
import { GameOnDisplay } from "./game-on-display";
import { LobbyOnDisplay } from "./lobby-on-display";

// A screen the whole room watches, such as a television. It is not a player. It shows what the phones
// show, laid out for a wide screen: styles that differ there look for data-landscape.
export function GameDisplay() {
  const connection = useDisplayConnection();

  return (
    <div className={styles.gameDisplay} data-landscape>
      <DisplayContents {...connection} />
    </div>
  );
}

function DisplayContents(connection: DisplayConnection) {
  const { gameDisplayView, isConnected, watchGame } = connection;
  if (gameDisplayView === null) {
    return (
      <div className={styles.stage}>
        <LobbyOnDisplay {...connection} />
      </div>
    );
  }
  return (
    <>
      <GamePicture image={displayBackgroundPicture} className={styles.background} />
      <GameOnDisplay view={gameDisplayView} onReturnToLobby={() => watchGame(null)} />
      {gameDisplayView.pause !== null && <DisconnectedPlayerModal pause={gameDisplayView.pause} />}
      {!isConnected && (
        <p role="alert" className={styles.reconnecting}>
          Reconnecting…
        </p>
      )}
    </>
  );
}
