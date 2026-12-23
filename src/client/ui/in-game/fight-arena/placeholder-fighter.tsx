import type { FighterBuild } from "@/shared-types/game/fight-recording";
import styles from "./fight-scene.module.scss";
import { readJoints, type Joints } from "./placeholder-poses";
import type { FighterAtTime } from "./read-fight-at";

// Stands in for the real artwork: a plain figure in the fighter's colour. Drawn from the middle of
// the feet, at the size the fight itself uses.
const shapes: Record<FighterBuild, { height: number; width: number; limb: number }> = {
  ordinary: { height: 1, width: 1, limb: 9 },
  fast: { height: 0.94, width: 1.1, limb: 7.5 },
  muscular: { height: 1.07, width: 1.25, limb: 13 },
};

const spiritFaces = ["😨", "😟", "😐", "🙂", "😁", "😁"];

export function PlaceholderFighter({
  fighterAtTime,
  colour,
}: {
  fighterAtTime: FighterAtTime;
  colour: string;
}) {
  const { fighter, pose, previousPose, millisecondsInPose, facing, mood, stamina } = fighterAtTime;
  const { height, width, limb } = shapes[fighter.build];
  const joints = readJoints(pose, previousPose, millisecondsInPose);
  const direction = facing === "right" ? 1 : -1;
  const isDown = pose === "knocked-out";

  function drawLine(...names: (keyof Joints)[]): string {
    return names.map((name) => joints[name].map((value) => value.toFixed(1)).join(",")).join(" ");
  }

  return (
    <g
      transform={`translate(${fighterAtTime.x.toFixed(1)} ${(-fighterAtTime.y).toFixed(1)})`}
      style={{ color: colour }}
      data-mood={mood}
      data-down={isDown || undefined}
      className={styles.fighter}
    >
      <ellipse className={styles.shadow} rx={isDown ? 44 : 24 * width} ry={6} />
      <g
        className={styles.figure}
        transform={`scale(${direction * width} ${-height})`}
        strokeWidth={limb}
      >
        <g className={styles.farLimbs}>
          <polyline points={drawLine("neck", "backElbow", "backHand")} />
          <polyline points={drawLine("hip", "backKnee", "backFoot")} />
        </g>
        <polyline points={drawLine("neck", "hip")} strokeWidth={limb * 1.7} />
        <polyline points={drawLine("hip", "frontKnee", "frontFoot")} />
        <polyline points={drawLine("neck", "frontElbow", "frontHand")} />
        <circle className={styles.head} cx={joints.head[0]} cy={joints.head[1]} r={9.5} />
      </g>
      {!isDown && (
        <g transform={`translate(0 ${-100 * height})`}>
          <rect className={styles.staminaTrack} x={-20} y={-3} width={40} height={4} />
          <rect className={styles.stamina} x={-20} y={-3} width={40 * stamina} height={4} />
          <text className={styles.face} y={-7}>
            {chooseFace(fighterAtTime)}
          </text>
        </g>
      )}
      <text className={styles.fighterName} y={17}>
        {fighter.name}
      </text>
    </g>
  );
}

function chooseFace({ pose, mood, spirit }: FighterAtTime): string {
  if (pose === "being-sick") return "🤮";
  if (pose === "flinching") return "😖";
  if (mood === "rampaging") return "😈";
  if (mood === "hallucinating") return "😱";
  return spiritFaces[spirit];
}
