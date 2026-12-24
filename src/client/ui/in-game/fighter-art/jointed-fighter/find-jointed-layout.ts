import type { Physique } from "@/shared-types/game/fighter";
import type { FighterFrame } from "../fighter-frames";
import { findJointedBody } from "./jointed-fighter-pictures";
import { layOutJointedFighter, type JointedLayout } from "./lay-out-jointed-fighter";

// A fight draws the same few layouts over and over again.
const knownLayouts = new Map<string, JointedLayout>();

export function findJointedLayout(physique: Physique, frame: FighterFrame): JointedLayout {
  const key = `${physique.size} ${physique.tone} ${frame}`;
  const known = knownLayouts.get(key);
  if (known !== undefined) return known;
  const { height } = findJointedBody(physique).attributes;
  const layout = layOutJointedFighter(physique, frame, height);
  knownLayouts.set(key, layout);
  return layout;
}
