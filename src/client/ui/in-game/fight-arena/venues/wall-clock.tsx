import type { VenueName } from "./fight-venues";
import { PaintedPixels } from "./painted-pixels";
import styles from "./wall-clock.module.scss";

// The middle of the empty display that is painted on each wall, and the room inside it.
const displays: Record<VenueName, { x: number; y: number; width: number; height: number }> = {
  "bookies-cellar": { x: 1004, y: 189, width: 80, height: 28 },
  "under-the-alley": { x: 1021, y: 136, width: 74, height: 27 },
};

// How wide a digit is, as a share of the size of the letters.
const digitWidth = 0.62;

// How long the fight has been going. It never says how long is left, because that would give away
// when somebody goes down.
export function WallClock({ venue, milliseconds }: { venue: VenueName; milliseconds: number }) {
  const { x, y, width, height } = displays[venue];
  const time = formatTime(milliseconds);
  return (
    <PaintedPixels>
      <text
        className={styles.wallClock}
        x={x}
        y={y}
        fontSize={Math.min(height, width / (time.length * digitWidth))}
        aria-hidden
      >
        {time}
      </text>
    </PaintedPixels>
  );
}

function formatTime(milliseconds: number): string {
  const totalSeconds = Math.floor(Math.max(0, milliseconds) / 1000);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${Math.floor(totalSeconds / 60)}:${seconds}`;
}
