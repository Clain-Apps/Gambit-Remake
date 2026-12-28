import { fighterModelChoices, type FighterModelChoice } from "@/shared-types/game/fighter-look";
import styles from "./fighter-models-picker.module.scss";

const choiceNames: Record<FighterModelChoice, string> = {
  latest: "Latest fighter models",
  legacy: "All legacy fighter models",
};

// The host's choice of how the fighters in their game are drawn.
export function FighterModelsPicker({
  chosenModels,
  isConnected,
  onChoose,
}: {
  chosenModels: FighterModelChoice;
  isConnected: boolean;
  onChoose(fighterModels: FighterModelChoice): void;
}) {
  return (
    <fieldset className={styles.fighterModels} disabled={!isConnected}>
      <legend>Fighter models</legend>
      {fighterModelChoices.map((choice) => (
        <label key={choice}>
          <input
            type="radio"
            name="fighter-models"
            checked={choice === chosenModels}
            onChange={() => onChoose(choice)}
          />
          {choiceNames[choice]}
        </label>
      ))}
    </fieldset>
  );
}
