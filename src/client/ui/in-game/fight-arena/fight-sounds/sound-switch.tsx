import styles from "./sound-switch.module.scss";

// Whether this phone plays the fight.
export type SoundChoice = { isSoundOn: boolean; onSetSoundOn(isSoundOn: boolean): void };

export function SoundSwitch({ isSoundOn, onSetSoundOn }: SoundChoice) {
  return (
    <button
      type="button"
      className={styles.soundSwitch}
      aria-label="Fight sounds"
      aria-pressed={isSoundOn}
      onClick={() => onSetSoundOn(!isSoundOn)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path className={styles.speaker} d="M3 9h4l5-4v14l-5-4H3z" />
        <path
          d={isSoundOn ? "M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" : "m16 9 6 6m0-6-6 6"}
        />
      </svg>
    </button>
  );
}
