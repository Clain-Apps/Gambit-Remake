import {
  missingArtColour,
  missingArtOutline,
} from "@/client/ui/in-game/fighter-art/missing-art-symbol";
import styles from "./fight-scene.module.scss";
import type { FighterAtTime } from "./read-fight-at";
import { StatusIconSlots } from "./status-icon-slots";

// What every fighter in the arena has around them, however their body is drawn.

// In the middle of the floor, and the same for everybody: strength and fitness show in the painted body,
// never in its size. Only distance makes a fighter look larger or smaller.
export const standingHeight = 115;

// Above the head, as a share of the standing height.
const roomForHair = 0.09;

export const shadowId = "fighter-shadow";

// The soft edge every shadow shares. A drawing with fighters in it needs this once.
export function FighterShadowGradient() {
  return (
    <defs>
      <radialGradient id={shadowId}>
        <stop offset="0" stopColor="#030607" stopOpacity="0.87" />
        <stop offset="0.73" stopColor="#030607" stopOpacity="0.5" />
        <stop offset="1" stopColor="#030607" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

// Only while another picture stands in for the one this frame should have.
export function MissingArtAboveHead({
  missingArt,
  height,
  isNamed,
}: {
  missingArt: string;
  // Of the picture below, in standing heights.
  height: number;
  isNamed: boolean;
}) {
  const y = -(height + roomForHair) * standingHeight;
  if (!isNamed) {
    return (
      <path
        d={missingArtOutline}
        transform={`translate(0 ${y.toFixed(1)}) scale(0.5)`}
        fill="#0009"
        stroke={missingArtColour}
        strokeWidth={2}
      />
    );
  }
  return (
    <text className={styles.missingArt} fontSize={6} y={y - 7}>
      {missingArt.split(": ").map((line, index) => (
        <tspan key={line} x={0} dy={index * 7}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

// Apart from the figure, so that it can go on top of whatever stands in front of the fighter.
export function FighterName({
  fighterAtTime: { fighter, pose, statuses },
  x,
  y,
  size,
}: {
  fighterAtTime: FighterAtTime;
  // The feet, or beside them when there is another name in the way.
  x: number;
  y: number;
  size: number;
}) {
  return (
    <>
      <text
        className={styles.fighterName}
        data-down={pose === "knocked-out" || undefined}
        fontSize={size.toFixed(1)}
        x={x.toFixed(1)}
        y={(size * 1.5 - y).toFixed(1)}
      >
        {fighter.name}
      </text>
      <StatusIconSlots statuses={statuses} x={x} y={size * 1.75 - y} size={size * 1.2} />
    </>
  );
}
