import type { FighterFrame } from "@/client/ui/in-game/fighter-art/fighter-frames";
import { measureFighterFrame } from "@/client/ui/in-game/fighter-art/measure-fighter-frame";
import {
  missingArtColour,
  missingArtOutline,
} from "@/client/ui/in-game/fighter-art/missing-art-symbol";
import { describeMissingArt } from "@/client/ui/in-game/fighter-art/painted-poses";
import type { FighterPortrait } from "@/shared-types/game/portrait";
import { chooseFighterFrame } from "./choose-fighter-frame";
import styles from "./fight-scene.module.scss";
import { PaintedFighter } from "./painted-fighter";
import { PlaceholderFighter } from "./placeholder-fighter";
import { readBodyMotion } from "./read-body-motion";
import type { FighterAtTime } from "./read-fight-at";

// In the middle of the floor, and the same for everybody: strength and fitness show in the painted body,
// never in its size. Only distance makes a fighter look larger or smaller.
export const standingHeight = 115;

// The plain figure is drawn at the size the fight itself uses.
const plainFigureHeight = 90;

export const fallenFrames: readonly FighterFrame[] = ["fall-back", "lying-down"];

const shadowId = "fighter-shadow";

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

// A fighter where they stand: their shadow and their body.
export function FighterFigure({
  fighterAtTime,
  portrait,
  frame = chooseFighterFrame(fighterAtTime),
  scale = 1,
  stepAcross = 0,
  namesMissingArt = false,
}: {
  fighterAtTime: FighterAtTime;
  // Null draws the plain figure.
  portrait: FighterPortrait | null;
  frame?: FighterFrame;
  // How large they look from where they stand.
  scale?: number;
  // Draws the body this far to the right of where they stand. Their shadow stays.
  stepAcross?: number;
  // Writes which art is missing, where a fight only shows a symbol.
  namesMissingArt?: boolean;
}) {
  const { pose, facing, mood, x, y } = fighterAtTime;
  const isDown = pose === "knocked-out";
  const isLying = fallenFrames.includes(frame);

  return (
    <g
      transform={`translate(${x.toFixed(1)} ${(-y).toFixed(1)}) scale(${scale.toFixed(3)})`}
      data-mood={isDown ? undefined : mood}
      data-down={isLying || undefined}
      className={styles.fighter}
    >
      {/* A shadow under somebody lying down makes them look as if they hover. */}
      {!isLying && (
        <ellipse
          rx={standingHeight * 0.29}
          ry={standingHeight * 0.069}
          fill={`url(#${shadowId})`}
        />
      )}
      <g
        className={styles.figure}
        transform={stepAcross === 0 ? undefined : `translate(${(stepAcross / scale).toFixed(1)} 0)`}
      >
        {portrait === null ? (
          <g transform={`scale(${(standingHeight / plainFigureHeight).toFixed(3)})`}>
            <PlaceholderFighter fighterAtTime={fighterAtTime} />
          </g>
        ) : (
          <g transform={describeBodyMotion(fighterAtTime)}>
            <PaintedFighter
              portrait={portrait}
              frame={frame}
              facing={facing}
              standingHeight={standingHeight}
            />
          </g>
        )}
      </g>
      {portrait !== null && (
        <MissingArtAboveHead portrait={portrait} frame={frame} isNamed={namesMissingArt} />
      )}
    </g>
  );
}

function describeBodyMotion(fighterAtTime: FighterAtTime): string {
  const { forwards, up, lean, width, height } = readBodyMotion(fighterAtTime);
  const direction = fighterAtTime.facing === "right" ? 1 : -1;
  const across = (forwards * standingHeight * direction).toFixed(2);
  return [
    `translate(${across} ${(-up * standingHeight).toFixed(2)})`,
    `rotate(${(lean * direction).toFixed(2)})`,
    `scale(${width.toFixed(3)} ${height.toFixed(3)})`,
  ].join(" ");
}

// Only while another picture stands in for the one this frame should have.
function MissingArtAboveHead({
  portrait,
  frame,
  isNamed,
}: {
  portrait: FighterPortrait;
  frame: FighterFrame;
  isNamed: boolean;
}) {
  const missingArt = describeMissingArt(portrait, frame);
  if (missingArt === null) return null;
  const { height } = measureFighterFrame(portrait, frame);
  const y = -(height + 0.06) * standingHeight;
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
    <text className={styles.missingArt} fontSize={6} y={y}>
      {missingArt}
    </text>
  );
}

// Apart from the figure, so that it can go on top of whatever stands in front of the fighter.
export function FighterName({
  fighterAtTime: { fighter, pose },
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
    <text
      className={styles.fighterName}
      data-down={pose === "knocked-out" || undefined}
      fontSize={size.toFixed(1)}
      x={x.toFixed(1)}
      y={(size * 1.5 - y).toFixed(1)}
    >
      {fighter.name}
    </text>
  );
}
