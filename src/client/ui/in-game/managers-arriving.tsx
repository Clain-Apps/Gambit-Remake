import { useEffect } from "react";
import { isStageFinished } from "@/client/asset-preloading/asset-preloader";
import { usePreloadProgress } from "@/client/asset-preloading/use-asset-preloading";
import { GamePicture } from "@/client/ui/game-picture";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { officeIcons } from "./manager-interface/pictures/office-pictures";
import styles from "./managers-arriving.module.scss";

// Shown before the first week, while the last pictures download. The server holds the clock until
// everybody is in, or until it has waited long enough.
export function ManagersArriving({
  gameView,
  isConnected,
  onArrive,
}: {
  gameView: PlayerGameView;
  isConnected: boolean;
  onArrive(): void;
}) {
  const { players, playerId } = gameView;
  const progress = usePreloadProgress()["game-start"];
  const { total, loaded, failed } = progress;
  const hasEverything = isStageFinished(progress);
  const hasArrived = players.find(({ id }) => id === playerId)?.hasArrived ?? false;
  const latecomers = players.filter((player) => !player.hasArrived && player.id !== playerId);

  useEffect(() => {
    if (hasEverything && isConnected && !hasArrived) onArrive();
    // Only when one of these changes: the callback is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasEverything, isConnected, hasArrived]);

  return (
    <section className={styles.managersArriving} aria-labelledby="managers-arriving-title">
      <h2 id="managers-arriving-title" className={styles.title}>
        {hasEverything ? "The lights are on" : "Opening your office"}
      </h2>
      <progress
        className={styles.progress}
        aria-label="Your office"
        max={Math.max(total, 1)}
        value={loaded + failed}
      />
      <p className={styles.explanation}>
        {hasEverything
          ? latecomers.length > 0
            ? `Waiting for ${latecomers.map(({ name }) => name).join(", ")}.`
            : "Here we go."
          : `${loaded + failed} of ${total} pictures hung. `}
        {failed > 0 && ` ${failed} never turned up, but you can play without them.`}
      </p>

      <ul className={styles.managers} aria-label="Managers">
        {players.map((player) => (
          <li key={player.id} className={styles.manager}>
            <GamePicture
              image={player.hasArrived ? officeIcons.lampOn : officeIcons.lampOff}
              className={styles.lamp}
            />
            <strong>{player.name}</strong>
            <span>{player.hasArrived ? "in the building" : "on the way"}</span>
          </li>
        ))}
      </ul>
      <p className={styles.explanation}>
        The first week&rsquo;s clock starts when everyone is in. The game will not wait long for
        anybody who is held up.
      </p>
    </section>
  );
}
