import { useSyncExternalStore } from "react";
import { muteOrUnmute, readVolume, setVolume, subscribeToVolume } from "@/client/ui/sound-volume";
import styles from "./volume-button.module.scss";

const panelId = "volume";

// How loud everything is, and one press for silence.
export function VolumeButton({ className }: { className: string }) {
  const volume = useSyncExternalStore(subscribeToVolume, readVolume, () => 1);
  const isMuted = volume === 0;
  const percentage = Math.round(volume * 100);

  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={isMuted ? "Volume: muted" : `Volume: ${percentage}%`}
        popoverTarget={panelId}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path className={styles.speaker} d="M3 9h4l5-4v14l-5-4H3z" />
          <path
            d={isMuted ? "m16 9 6 6m0-6-6 6" : "M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"}
          />
        </svg>
      </button>
      <div id={panelId} popover="auto" className={styles.panel} aria-label="Volume">
        <label>
          Volume
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={percentage}
            onChange={({ target }) => setVolume(Number(target.value) / 100)}
          />
        </label>
        <button type="button" onClick={muteOrUnmute}>
          {isMuted ? "Unmute" : "Mute"}
        </button>
      </div>
    </>
  );
}
