import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { PlayerProfile } from "@/shared-types/player-accounts/account-messages";
import styles from "./landing-page.module.scss";

// On a device that has been played on: one press for whoever is holding it.
export function WhoIsPlaying({
  visiting,
  profiles,
  isEntering,
  onPick,
  onSomeoneElse,
}: {
  visiting: boolean;
  profiles: PlayerProfile[];
  isEntering: boolean;
  onPick(playerName: string): void;
  onSomeoneElse(): void;
}) {
  const current = profiles.find((profile) => profile.isCurrent);
  return (
    <section aria-labelledby="who-is-playing">
      {current ? (
        <>
          <div className={styles.welcome}>
            <Portrait
              portrait={current.manager ?? null}
              name={current.name}
              className={styles.profileFace}
            />
            <div>
              <small>Welcome back</small>
              <h2 id="who-is-playing">{current.name}</h2>
            </div>
          </div>
          <button
            type="button"
            className={styles.continueButton}
            disabled={isEntering}
            onClick={() => onPick(current.name)}
          >
            Continue to lobby <span aria-hidden="true">&rarr;</span>
          </button>
        </>
      ) : (
        <>
          <h2 id="who-is-playing" className={styles.nameLabel}>
            Choose a player
          </h2>
          <ul className={styles.profiles}>
            {profiles.map(({ name, manager }) => (
              <li key={name}>
                <button
                  type="button"
                  className={styles.displayButton + " " + styles.wideButton}
                  disabled={isEntering}
                  onClick={() => onPick(name)}
                >
                  <Portrait portrait={manager ?? null} name={name} className={styles.profileFace} />
                  {name}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <button
        type="button"
        className={styles.switchButton}
        disabled={isEntering}
        onClick={onSomeoneElse}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="9" cy="7" r="4" />
          <path d="M2 20a7 7 0 0 1 14 0M15 10h7m-3-3 3 3-3 3" />
        </svg>
        {visiting ? "Back to original player" : "Switch player"}
      </button>
    </section>
  );
}
