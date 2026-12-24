import { useEffect, useRef } from "react";
import type { GamePause } from "@/shared-types/game/game-pause";
import styles from "./disconnected-player-modal.module.scss";

// The game stands still until everybody is back, or until everybody who is left has voted to go on
// without whoever is missing. A game display shows it without a player of its own.
export function DisconnectedPlayerModal({
  pause: { disconnectedPlayers, votingPlayers },
  playerId,
  onVoteToDropPlayer,
}: {
  pause: GamePause;
  playerId?: string;
  onVoteToDropPlayer?(playerId: string, isInFavour: boolean): void;
}) {
  const dialogReference = useRef<HTMLDialogElement>(null);

  // A modal dialog, because only that covers the office's own dialog.
  useEffect(() => dialogReference.current?.showModal(), []);

  return (
    <dialog
      ref={dialogReference}
      className={styles.disconnectedPlayerModal}
      aria-labelledby="game-paused-title"
      onCancel={(event) => event.preventDefault()}
      // Some browsers let a second press of Escape through.
      onClose={(event) => event.currentTarget.showModal()}
    >
      <h2 id="game-paused-title">Game Paused</h2>
      <p>
        The following player(s) have disconnected, wait for them to reconnect or vote to drop the
        player and continue without them.
      </p>
      <div className={styles.votes}>
        <table>
          <thead>
            <tr>
              <th scope="col">Disconnected</th>
              {disconnectedPlayers.map(({ id, name }) => (
                <th key={id} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {votingPlayers.map((voter) => {
              const isYou = voter.id === playerId;
              return (
                <tr key={voter.id} data-is-you={isYou}>
                  <th scope="row">{isYou ? "Your vote" : `${voter.name}’s vote`}</th>
                  {disconnectedPlayers.map(({ id, name }) => {
                    const isInFavour = voter.votesToDrop.includes(id);
                    const vote = isInFavour ? "Drop" : "Don’t drop";
                    return (
                      <td key={id}>
                        {isYou ? (
                          <button
                            type="button"
                            className={styles.vote}
                            aria-pressed={isInFavour}
                            aria-label={`Drop ${name}`}
                            data-drop={isInFavour}
                            onClick={() => onVoteToDropPlayer?.(id, !isInFavour)}
                          >
                            {vote}
                          </button>
                        ) : (
                          <span className={styles.vote} data-drop={isInFavour}>
                            {vote}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </dialog>
  );
}
