import { useEffect, useRef } from "react";
import styles from "./leave-game-dialog.module.scss";

// Leaving stops the game for everybody else, so it takes a second press.
export function LeaveGameDialog({ onStay, onLeave }: { onStay(): void; onLeave(): void }) {
  const dialogReference = useRef<HTMLDialogElement>(null);
  useEffect(() => dialogReference.current?.showModal(), []);

  return (
    <dialog
      ref={dialogReference}
      className={styles.leaveGameDialog}
      aria-labelledby="leave-game-title"
      onClose={onStay}
    >
      <h2 id="leave-game-title">Leave the game?</h2>
      <p>
        Everybody has to wait for you, unless they vote to go on without you. Until then you can
        rejoin from the lobby.
      </p>
      <div className={styles.choices}>
        <button type="button" onClick={onStay}>
          Stay
        </button>
        <button type="button" data-emphasis="primary" onClick={onLeave}>
          Leave
        </button>
      </div>
    </dialog>
  );
}
