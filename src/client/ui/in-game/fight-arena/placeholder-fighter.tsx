import type { FighterBuild } from "@/shared-types/game/fight-recording";
import styles from "./fight-scene.module.scss";
import { readJoints, type Joints } from "./placeholder-poses";
import type { FighterAtTime } from "./read-fight-at";

const shapes: Record<FighterBuild, { width: number; limb: number }> = {
  ordinary: { width: 1, limb: 9 },
  fast: { width: 1.1, limb: 7.5 },
  muscular: { width: 1.25, limb: 13 },
};

// A plain figure in the fighter's colour, for when the painted art is missing or not wanted. Drawn
// from the middle of the feet, at the size the fight itself uses.
export function PlaceholderFighter({
  fighterAtTime: { fighter, pose, previousPose, millisecondsInPose, facing },
  heightShare,
}: {
  fighterAtTime: FighterAtTime;
  heightShare: number;
}) {
  const { width, limb } = shapes[fighter.build];
  const joints = readJoints(pose, previousPose, millisecondsInPose);
  const direction = facing === "right" ? 1 : -1;

  function drawLine(...names: (keyof Joints)[]): string {
    return names.map((name) => joints[name].map((value) => value.toFixed(1)).join(",")).join(" ");
  }

  return (
    <g
      className={styles.plainFigure}
      transform={`scale(${direction * width} ${-heightShare})`}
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
  );
}
