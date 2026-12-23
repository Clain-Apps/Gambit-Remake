import type { FighterFrame } from "@/client/ui/in-game/fighter-art/fighter-frames";
import type { FighterBuild } from "@/shared-types/game/fight-recording";
import type { FighterPortrait } from "@/shared-types/game/portrait";
import { chooseFighterFrame } from "./choose-fighter-frame";
import styles from "./fight-scene.module.scss";
import { PaintedFighter } from "./painted-fighter";
import { PlaceholderFighter } from "./placeholder-fighter";
import type { FighterAtTime } from "./read-fight-at";

const standingHeight = 90;

const heightShares: Record<FighterBuild, number> = { ordinary: 1, fast: 0.94, muscular: 1.07 };

const fallenFrames: FighterFrame[] = ["fall-back", "lying-down"];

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

// A fighter where they stand: shadow, body, stamina and name. The ring at their feet, the bar and the
// name are in their own colour, because two fighters can look alike.
export function FighterFigure({
  fighterAtTime,
  colour,
  portrait,
  frame = chooseFighterFrame(fighterAtTime),
}: {
  fighterAtTime: FighterAtTime;
  colour: string;
  // Null draws the plain figure.
  portrait: FighterPortrait | null;
  frame?: FighterFrame;
}) {
  const { fighter, pose, facing, mood, stamina, x, y } = fighterAtTime;
  const heightShare = heightShares[fighter.build];
  const height = standingHeight * heightShare;
  const isDown = pose === "knocked-out";
  const isLying = fallenFrames.includes(frame);

  return (
    <g
      transform={`translate(${x.toFixed(1)} ${(-y).toFixed(1)})`}
      style={{ color: colour }}
      data-mood={isDown ? undefined : mood}
      data-down={isLying || undefined}
      className={styles.fighter}
    >
      <ellipse
        rx={height * (isLying ? 0.55 : 0.29)}
        ry={height * 0.069}
        fill={`url(#${shadowId})`}
      />
      {!isDown && <ellipse className={styles.ring} rx={height * 0.27} ry={height * 0.075} />}
      <g className={styles.figure}>
        {portrait === null ? (
          <PlaceholderFighter fighterAtTime={fighterAtTime} heightShare={heightShare} />
        ) : (
          <PaintedFighter
            portrait={portrait}
            frame={frame}
            facing={facing}
            standingHeight={height}
          />
        )}
      </g>
      {!isDown && pose !== "victorious" && (
        <g transform={`translate(0 ${-100 * heightShare})`}>
          <rect className={styles.staminaTrack} x={-20} y={-3} width={40} height={4} />
          <rect className={styles.stamina} x={-20} y={-3} width={40 * stamina} height={4} />
        </g>
      )}
      <text className={styles.fighterName} y={17}>
        {fighter.name}
      </text>
    </g>
  );
}
