import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { PlayerProfile } from "@/shared-types/player-accounts/account-messages";
import styles from "./landing-page.module.scss";

// On a device that has been played on: one press for whoever is holding it.
export function WhoIsPlaying({
  profiles,
  isEntering,
  onPick,
  onSomeoneElse,
}: {
  profiles: PlayerProfile[];
  isEntering: boolean;
  onPick(playerName: string): void;
  onSomeoneElse(): void;
}) {
  return (
    <section aria-labelledby="who-is-playing">
      <h2 id="who-is-playing" className={styles.nameLabel}>
        Who’s playing?
      </h2>
      <ul className={styles.profiles}>
        {profiles.map(({ name, manager }) => (
          <li key={name}>
            <button
              type="button"
              className={`${styles.displayButton} ${styles.wideButton}`}
              aria-disabled={isEntering}
              onClick={() => onPick(name)}
            >
              <Portrait portrait={manager ?? null} name={name} className={styles.profileFace} />
              {name}
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className={`${styles.displayButton} ${styles.wideButton}`}
        onClick={onSomeoneElse}
      >
        Someone else
      </button>
    </section>
  );
}
