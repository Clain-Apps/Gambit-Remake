import { registerImage } from "@/client/asset-preloading/game-image";
import { GamePicture } from "@/client/ui/game-picture";
import styles from "./fight-call.module.scss";
import fightCall from "./fight-call.webp";

const fightCallPicture = registerImage({
  source: fightCall,
  neededFor: "in-game",
  isReadyMade: true,
});

// Longer than the animation in the stylesheet, which ends by itself. The server may correct the clock
// on the way, and that must not cut it short.
const longestCallMilliseconds = 2400;

// "FIGHT!" explodes over the ring as the countdown ends, then gets out of the way of the fighters.
export function FightCall({ milliseconds }: { milliseconds: number }) {
  if (milliseconds >= longestCallMilliseconds) return null;
  const isCalled = milliseconds >= 0;

  return (
    // There unseen during the countdown, so that a phone has it ready to draw at zero.
    <div className={styles.fightCall} data-called={isCalled || undefined} aria-hidden={!isCalled}>
      <GamePicture
        image={fightCallPicture}
        alt="Fight!"
        className={styles.picture}
        fallback={<p className={styles.words}>Fight!</p>}
      />
    </div>
  );
}
