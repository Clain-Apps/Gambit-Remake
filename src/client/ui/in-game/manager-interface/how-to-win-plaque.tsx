import { GamePicture } from "@/client/ui/game-picture";
import { useOffice } from "./office-context";
import styles from "./office-scene.module.scss";
import { abilityPictures } from "./pictures/ability-pictures";

const routes = [
  { name: "Wealth", picture: abilityPictures["wealth-victory"] },
  { name: "Sinister", picture: abilityPictures["sinister-victory"] },
  { name: "Domination", picture: abilityPictures["domination-victory"] },
];

// The sign on the office wall. The whole sign opens How to Win.
export function HowToWinPlaque() {
  const { openPage } = useOffice();

  return (
    <button
      type="button"
      className={styles.howToWinPlaque}
      onClick={() => openPage({ name: "how-to-win" })}
    >
      <span className={styles.plaqueTitle}>How to Win</span>
      {routes.map(({ name, picture }) => (
        <span key={name} className={styles.plaqueRoute}>
          <GamePicture image={picture} className={styles.plaqueIcon} />
          <span className={styles.plaqueRouteName}>{name}</span>
        </span>
      ))}
    </button>
  );
}
