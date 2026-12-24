import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import { managerPortraits, type ManagerPortrait } from "@/shared-types/game/portrait";
import styles from "./manager-picker.module.scss";

const choicesId = "manager-choices";

// Lets a player choose who they are in the game. Without a choice, the game deals them somebody.
export function ManagerPicker({
  chosenManager,
  takenManagers,
  isConnected,
  onChooseManager,
}: {
  chosenManager: ManagerPortrait | undefined;
  // Chosen by others in the same game.
  takenManagers: ManagerPortrait[];
  isConnected: boolean;
  onChooseManager(manager: ManagerPortrait | null): void;
}) {
  return (
    <div className={styles.managerPicker}>
      <button type="button" className={styles.openButton} popoverTarget={choicesId}>
        <Portrait portrait={chosenManager ?? null} name="?" className={styles.chosenFace} />
        {chosenManager === undefined ? "Pick your manager" : "Your manager"}
      </button>

      {/* The browser closes it on Escape, or a press anywhere else. */}
      <div id={choicesId} popover="auto" className={styles.choices} aria-label="Pick your manager">
        <h2>Pick your manager</h2>
        <ul>
          {managerPortraits.map((manager, index) => {
            const isTaken = takenManagers.includes(manager);
            return (
              <li key={manager}>
                <button
                  type="button"
                  aria-label={`Manager ${index + 1}${isTaken ? ", taken" : ""}`}
                  aria-pressed={manager === chosenManager}
                  disabled={!isConnected || isTaken}
                  popoverTarget={choicesId}
                  popoverTargetAction="hide"
                  onClick={() => onChooseManager(manager)}
                >
                  <Portrait portrait={manager} name={`${index + 1}`} className={styles.face} />
                  {isTaken && <span className={styles.taken}>Taken</span>}
                </button>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          className={styles.surpriseButton}
          aria-pressed={chosenManager === undefined}
          disabled={!isConnected}
          popoverTarget={choicesId}
          popoverTargetAction="hide"
          onClick={() => onChooseManager(null)}
        >
          Surprise me
        </button>
      </div>
    </div>
  );
}
