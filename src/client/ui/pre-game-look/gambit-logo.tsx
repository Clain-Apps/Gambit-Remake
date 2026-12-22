import { registerImage } from "@/client/asset-preloading/game-image";
import { GamePicture } from "@/client/ui/game-picture";
import gambitLogo from "./gambit-logo.webp";
import styles from "./gambit-logo.module.scss";

const gambitLogoPicture = registerImage({
  source: gambitLogo,
  neededFor: "entrance",
  width: 256,
});

export function GambitLogo() {
  return (
    <h1>
      <GamePicture
        image={gambitLogoPicture}
        alt="Gambit"
        className={styles.logo}
        fallback="Gambit"
      />
    </h1>
  );
}
