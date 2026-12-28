import type { FighterFrame } from "@/client/ui/in-game/fighter-art/fighter-frames";
import {
  missingArtColour,
  missingArtOutline,
} from "@/client/ui/in-game/fighter-art/missing-art-symbol";
import { describeMissingMomentArt } from "./describe-missing-moment-art";
import { readFighterSprite } from "@/client/ui/in-game/fighter-generations/read-fighter-sprite";
import { StickFigure } from "@/client/ui/in-game/fighter-generations/stick-figure/stick-figure";
import { chooseStickColour } from "@/client/ui/in-game/fighter-generations/stick-figure/stick-figure-sprite";
import type { FighterLook } from "@/shared-types/game/fighter-look";
import { chooseFighterFrame } from "./choose-fighter-frame";
import styles from "./fight-scene.module.scss";
import { readBodyMotion } from "./read-body-motion";
import type { FighterAtTime } from "./read-fight-at";
import { readVisibleCondition } from "./read-visible-condition";
import { StatusIconSlots } from "./status-icon-slots";

// In the middle of the floor, and the same for everybody: strength and fitness show in the painted body,
// never in its size. Only distance makes a fighter look larger or smaller.
export const standingHeight = 115;

// The plain figure is drawn at the size the fight itself uses.
const plainFigureHeight = 90;

export const fallenFrames: readonly FighterFrame[] = ["fall-back", "lying-down"];

// Above the head, as a share of the standing height.
const roomForHair = 0.09;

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
  look,
  frame = chooseFighterFrame(fighterAtTime),
  scale = 1,
  stepAcross = 0,
  namesMissingArt = false,
}: {
  fighterAtTime: FighterAtTime;
  // Null draws a stick figure, as for those whose generation is one.
  look: FighterLook | null;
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
  const sprite =
    look && look.generation !== "stick-figure"
      ? readFighterSprite(look, frame, readVisibleCondition(fighterAtTime), fighterAtTime.spirit)
      : null;
  const missingArt = sprite && (sprite.missingArt ?? describeMissingMomentArt(fighterAtTime));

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
        {sprite === null ? (
          <g transform={`scale(${(standingHeight / plainFigureHeight).toFixed(3)})`}>
            <StickFigure
              fighterAtTime={fighterAtTime}
              colour={look === null ? undefined : chooseStickColour(look)}
            />
          </g>
        ) : (
          // The 3D fighter's own animations move their body.
          <g
            transform={
              look?.generation === "blender-model" ? undefined : describeBodyMotion(fighterAtTime)
            }
          >
            {/* The art faces right, and is turned round about the feet. */}
            <g
              transform={`scale(${facing === "left" ? -standingHeight : standingHeight} ${standingHeight})`}
            >
              {sprite.picture}
            </g>
          </g>
        )}
      </g>
      {sprite !== null && missingArt !== null && (
        <MissingArtAboveHead
          missingArt={missingArt}
          height={-sprite.box.top}
          isNamed={namesMissingArt}
        />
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
      <StatusIconSlots statuses={fighter.statuses} x={x} y={size * 1.75 - y} size={size * 1.2} />
    </>
  );
}
