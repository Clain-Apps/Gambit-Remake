import { NeonButton } from "@/client/ui/matchmaking-lobby/neon-button";
import styles from "./playing-elsewhere.module.scss";

// What is left on a device when its player has gone on playing on another one.
export function PlayingElsewhere() {
  return (
    <section className={styles.playingElsewhere} aria-labelledby="playing-elsewhere-title">
      <h1 id="playing-elsewhere-title">You’re playing somewhere else</h1>
      <p>Gambit moved to the device or tab you opened it on last. Your game moves with you.</p>
      {/* A page that is opened anew has its player again. */}
      <NeonButton colour="blue" onClick={() => window.location.reload()}>
        Play here
      </NeonButton>
    </section>
  );
}
