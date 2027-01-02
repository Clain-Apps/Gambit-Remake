import { useSyncExternalStore } from "react";
import { muteOrUnmute, readVolume, setVolume, subscribeToVolume } from "@/client/ui/sound-volume";

// The slider and the press for silence. Whatever shows it gives it its look.
export function VolumeControl() {
  const volume = useSyncExternalStore(subscribeToVolume, readVolume, () => 1);
  const percentage = Math.round(volume * 100);

  return (
    <>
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
        {volume === 0 ? "Unmute" : "Mute"}
      </button>
    </>
  );
}
