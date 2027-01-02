import { gameModes, type GameMode } from "@/shared-types/game/game-mode";
import { gameModeNames } from "./game-mode-names";
import styles from "./game-settings-picker.module.scss";

// The host's choice of how much there is to their game.
export function GameModePicker({
  name = "game-mode",
  chosenMode,
  isConnected,
  onChoose,
}: {
  // Needed where there is a second picker on the page.
  name?: string;
  chosenMode: GameMode;
  isConnected: boolean;
  onChoose(gameMode: GameMode): void;
}) {
  return (
    <fieldset className={styles.gameSetting} disabled={!isConnected}>
      <legend>Mode</legend>
      {gameModes.map((gameMode) => (
        <label key={gameMode}>
          <input
            type="radio"
            name={name}
            checked={gameMode === chosenMode}
            onChange={() => onChoose(gameMode)}
          />
          {gameModeNames[gameMode]}
        </label>
      ))}
    </fieldset>
  );
}
