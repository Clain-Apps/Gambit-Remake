import type { FighterBuild } from "@/shared-types/game/fight-recording";
import type { FighterAtTime } from "../../../fight-arena/read-fight-at";
import styles from "./stick-figure.module.scss";
import { readJoints, type Joints } from "./stick-figure-poses";

const shapes: Record<FighterBuild, { width: number; limb: number }> = {
  ordinary: { width: 1, limb: 9 },
  fast: { width: 1.1, limb: 7.5 },
  muscular: { width: 1.25, limb: 13 },
};

// The very first fighters: a stick figure in pink or blue. It also stands in for art that has not
// arrived yet. Drawn from the middle of the feet, at a standing height of 90.
export function StickFigure({
  fighterAtTime: { fighter, pose, previousPose, millisecondsInPose, facing },
  colour,
}: {
  fighterAtTime: Pick<
    FighterAtTime,
    "fighter" | "pose" | "previousPose" | "millisecondsInPose" | "facing"
  >;
  // Without one, the figure is grey.
  colour?: string;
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
      transform={`scale(${direction * width} -1)`}
      strokeWidth={limb}
      style={colour === undefined ? undefined : { color: colour }}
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
