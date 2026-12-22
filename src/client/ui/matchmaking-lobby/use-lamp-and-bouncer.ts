import { useEffect, useRef, useState } from "react";
import { decodeImage } from "@/client/asset-preloading/game-image";
import { createFlickeringLamp } from "@/client/ui/pre-game-look/flickering-lamp";
import { playNowAndThen, type Sequence } from "@/client/ui/pre-game-look/play-now-and-then";
import { bouncerPosesPicture } from "./lobby-pictures";

// Poses in bouncer-poses.webp, counted from the left. He stands in the first.
const nod: Sequence = [
  [0, 0],
  [85, 1],
  [177, 2],
  [462, 1],
  [570, 0],
];
const glance: Sequence = [
  [0, 0],
  [70, 3],
  [156, 4],
  [803, 3],
  [918, 0],
];
export const poseSize = { width: 192, height: 606 };

// The lamp flickers and the bouncer nods or glances, each in its own time. Both move with the rain's
// frames, so the lamp and the rain it lights always change together.
export function useLampAndBouncer() {
  const unlitAlleyReference = useRef<HTMLDivElement>(null);
  const bouncerReference = useRef<HTMLCanvasElement>(null);
  const [scenery] = useState(createLampAndBouncer);
  const [hasPoses, setHasPoses] = useState(false);

  useEffect(() => {
    const unlitAlley = unlitAlleyReference.current;
    const bouncer = bouncerReference.current;
    if (unlitAlley === null || bouncer === null) return;
    let hasLeft = false;
    scenery.showLampOn(unlitAlley);
    decodeImage(bouncerPosesPicture)
      .then((poses) => {
        if (hasLeft) return;
        scenery.showBouncerOn(bouncer, poses);
        setHasPoses(true);
      })
      // He stands still without them.
      .catch(() => undefined);
    return () => {
      hasLeft = true;
    };
  }, [scenery]);

  return { unlitAlleyReference, bouncerReference, hasPoses, scenery };
}

function createLampAndBouncer() {
  const lamp = createFlickeringLamp();
  const bouncer = playNowAndThen({
    sequences: [nod, glance],
    restingValue: 0,
    shortestRest: 4200,
    longestRest: 9300,
  });
  let shownPose = 0;
  let showPose: (pose: number) => void = () => undefined;

  function changePose(pose: number): void {
    if (pose !== shownPose) showPose(pose);
    shownPose = pose;
  }

  function showBouncerOn(canvas: HTMLCanvasElement, poses: HTMLImageElement): void {
    showPose = (pose) => drawPose(canvas, poses, pose);
    showPose(shownPose);
  }

  function move(milliseconds: number): number {
    changePose(bouncer.advance(milliseconds));
    return lamp.move(milliseconds);
  }

  function rest(): void {
    lamp.rest();
    bouncer.rest();
    changePose(0);
  }

  return { move, rest, showLampOn: lamp.showOn, showBouncerOn };
}

function drawPose(canvas: HTMLCanvasElement, poses: HTMLImageElement, pose: number): void {
  const { width, height } = poseSize;
  const context = canvas.getContext("2d");
  context?.clearRect(0, 0, width, height);
  context?.drawImage(poses, pose * width, 0, width, height, 0, 0, width, height);
}
