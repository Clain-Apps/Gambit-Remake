import { GamePicture } from "@/client/ui/game-picture";
import { neonFistPicture } from "./gambit-logo-picture";
import styles from "./gambit-logo.module.scss";

// The neon fist and the name. The fist is also the app's icon.
export function GambitLogo({ titleId }: { titleId?: string }) {
  return (
    <div className={styles.logo}>
      <GamePicture image={neonFistPicture} className={styles.fist} />
      <h1 id={titleId} className={styles.name}>
        Gambit
      </h1>
    </div>
  );
}
