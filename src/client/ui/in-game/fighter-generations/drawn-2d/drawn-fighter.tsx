import type { FighterFrame } from "@/client/ui/in-game/fighter-art/fighter-frames";
import type { FighterLook } from "@/shared-types/game/fighter-look";
import { describeMissingMomentArt } from "../../fight-arena/describe-missing-moment-art";
import styles from "../../fight-arena/fight-scene.module.scss";
import { MissingArtAboveHead, shadowId, standingHeight } from "../../fight-arena/fighter-figure";
import type { FighterAtTime, Strike } from "../../fight-arena/read-fight-at";
import { readFlourish, type Flourish } from "../../fight-arena/read-flourish";
import { readVisibleCondition } from "../../fight-arena/read-visible-condition";
import { readFighterSprite } from "../read-fighter-sprite";
import { chooseFighterFrame } from "./choose-fighter-frame";
import { readBodyMotion } from "./read-body-motion";
import { StickFigure } from "./stick-figure/stick-figure";
import { chooseStickColour } from "./stick-figure/stick-figure-sprite";

// The 2D art in the arena: a still picture for each frame, moved about by read-body-motion.ts.

// How far apart two fighters stand when the painted fist or foot meets the jaw, as a share of their
// standing height.
export const drawnContactDistances: Record<Strike["kind"], number> = {
  punch: 0.465,
  kick: 0.465,
};

// The plain figure is drawn at the size the fight itself uses.
const plainFigureHeight = 90;
// How high the face of a plain figure is, as a share of their height.
const plainFaceHeight = 0.88;

const fallenFrames: readonly FighterFrame[] = ["fall-back", "lying-down"];

// Where the face is from the feet, in standing heights, forwards and up. Null for the fallen.
export function findDrawnFace(
  fighterAtTime: FighterAtTime,
  look: FighterLook | null,
): { across: number; up: number } | null {
  const frame = chooseFighterFrame(fighterAtTime);
  if (fighterAtTime.pose === "knocked-out" || fallenFrames.includes(frame)) return null;
  if (look === null || look.generation === "stick-figure") {
    return { across: 0, up: plainFaceHeight };
  }
  return readFighterSprite(look, frame).face;
}

// A fighter where they stand: their shadow and their body.
export function DrawnFighter({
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
  const flourish = readFlourish(fighterAtTime);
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
      data-skillful={flourish !== null || undefined}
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
        <g transform={flourish === null ? undefined : describeFlourish(flourish, facing)}>
          {sprite === null ? (
            <g transform={`scale(${(standingHeight / plainFigureHeight).toFixed(3)})`}>
              <StickFigure
                fighterAtTime={fighterAtTime}
                colour={look === null ? undefined : chooseStickColour(look)}
              />
            </g>
          ) : (
            <g transform={describeBodyMotion(fighterAtTime)}>
              {/* The art faces right, and is turned round about the feet. */}
              <g
                transform={`scale(${facing === "left" ? -standingHeight : standingHeight} ${standingHeight})`}
              >
                {sprite.picture}
              </g>
            </g>
          )}
        </g>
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

function describeFlourish(
  { forwards, up, spin }: Flourish,
  facing: FighterAtTime["facing"],
): string {
  const direction = facing === "right" ? 1 : -1;
  const across = (forwards * standingHeight * direction).toFixed(2);
  const middleOfBody = (-standingHeight / 2).toFixed(2);
  return [
    `translate(${across} ${(-up * standingHeight).toFixed(2)})`,
    `rotate(${(spin * direction).toFixed(2)} 0 ${middleOfBody})`,
  ].join(" ");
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
