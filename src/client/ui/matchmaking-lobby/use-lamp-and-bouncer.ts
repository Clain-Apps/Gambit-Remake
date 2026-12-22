import { useEffect, useRef, useState } from "react";
import { decodeImage } from "@/client/asset-preloading/game-image";
import { bouncerPosesPicture } from "./lobby-pictures";
import { playNowAndThen, type Sequence } from "./play-now-and-then";

// How bright the teal lamp is, from 0 to 1, as its tube fails and catches again.
const lampFlickers: Sequence[] = [
  [
    [0, 0.44],
    [80, 0.98],
    [159, 0.06],
    [283, 0.86],
    [410, 0.59],
    [493, 1],
  ],
  [
    [0, 0.18],
    [126, 0.7],
    [199, 0.12],
    [280, 0.96],
    [470, 0.8],
    [610, 1],
  ],
  [
    [0, 0.62],
    [130, 0.31],
    [230, 1],
  ],
];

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
  const lamp = playNowAndThen({
    sequences: lampFlickers,
    restingValue: 1,
    shortestRest: 2400,
    longestRest: 6000,
  });
  const bouncer = playNowAndThen({
    sequences: [nod, glance],
    restingValue: 0,
    shortestRest: 4200,
    longestRest: 9300,
  });
  let shownBrightness = 1;
  let shownPose = 0;
  let showBrightness: (brightness: number) => void = () => undefined;
  let showPose: (pose: number) => void = () => undefined;

  function show(brightness: number, pose: number): void {
    if (brightness !== shownBrightness) showBrightness(brightness);
    if (pose !== shownPose) showPose(pose);
    shownBrightness = brightness;
    shownPose = pose;
  }

  function showLampOn(unlitAlley: HTMLElement): void {
    showBrightness = (brightness) => {
      unlitAlley.style.opacity = String(1 - brightness);
    };
  }

  function showBouncerOn(canvas: HTMLCanvasElement, poses: HTMLImageElement): void {
    showPose = (pose) => drawPose(canvas, poses, pose);
    showPose(shownPose);
  }

  function move(milliseconds: number): number {
    const brightness = lamp.advance(milliseconds);
    show(brightness, bouncer.advance(milliseconds));
    return brightness;
  }

  function rest(): void {
    lamp.rest();
    bouncer.rest();
    show(1, 0);
  }

  return { move, rest, showLampOn, showBouncerOn };
}

function drawPose(canvas: HTMLCanvasElement, poses: HTMLImageElement, pose: number): void {
  const { width, height } = poseSize;
  const context = canvas.getContext("2d");
  context?.clearRect(0, 0, width, height);
  context?.drawImage(poses, pose * width, 0, width, height, 0, 0, width, height);
}
