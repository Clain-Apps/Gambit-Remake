import { useEffect, useRef } from "react";
import { decodeImage } from "@/client/asset-preloading/game-image";
import {
  countDrops,
  createDrop,
  isNear,
  moveDrop,
  rainDepths,
  scatterDrop,
  type Area,
  type Drop,
  type RainDepth,
} from "./falling-drops";
import { rainPictures } from "./rain-pictures";
import { measureLight, type MovingScenery, type RainScene } from "./rain-scene";

type DescribeScene = (artworkWidth: number, artworkHeight: number) => RainScene;

type RainLayer = {
  depth: RainDepth;
  context: CanvasRenderingContext2D;
  picture: HTMLImageElement;
  area: Area;
  drops: Drop[];
};

const sharpestPixelRatio = 2;
// After a stall, the rain carries on instead of leaping ahead.
const longestStepSeconds = 0.05;
const windDegrees = 6;

// Rain over an artwork. Both canvases are placed over the part of the artwork that is on screen, and
// the artwork is the element they stand in. The near rain is drawn on the second canvas, so that
// something can stand between the two; without one, all the rain is on the first.
//
// describeScene and scenery must be the same ones every time.
export function useRain(describeScene: DescribeScene, scenery?: MovingScenery) {
  const canvasReference = useRef<HTMLCanvasElement>(null);
  const nearCanvasReference = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasReference.current;
    if (canvas === null) return;
    let stopRain: (() => void) | undefined;
    let hasLeft = false;

    Promise.all(rainDepths.map((depth) => decodeImage(rainPictures[depth])))
      .then((pictures) => {
        if (hasLeft) return;
        stopRain = startRain(canvas, nearCanvasReference.current, pictures, describeScene, scenery);
      })
      // The scene is whole without its rain.
      .catch(() => undefined);

    return () => {
      hasLeft = true;
      stopRain?.();
    };
  }, [describeScene, scenery]);

  return { canvasReference, nearCanvasReference };
}

function startRain(
  canvas: HTMLCanvasElement,
  nearCanvas: HTMLCanvasElement | null,
  pictures: HTMLImageElement[],
  describeScene: DescribeScene,
  scenery: MovingScenery | undefined,
): () => void {
  const canvases = nearCanvas === null ? [canvas] : [canvas, nearCanvas];
  const context = canvas.getContext("2d");
  const nearContext = nearCanvas === null ? context : nearCanvas.getContext("2d");
  if (context === null || nearContext === null) return () => undefined;

  const layers = rainDepths.map((depth, index): RainLayer => ({
    depth,
    context: depth === "near" ? nearContext : context,
    picture: pictures[index],
    area: { left: 0, top: 0, right: 0, bottom: 0 },
    drops: [],
  }));
  const prefersNoMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let scene = describeScene(1, 1);
  let pixelRatio = 1;
  let secondsOfRain = 0;
  let lampBrightness = 1;
  let lastFrameTime: number | undefined;
  let frameRequest = 0;

  function fitToScreen(): void {
    const artwork = canvas.offsetParent;
    if (artwork === null) return;
    pixelRatio = Math.min(window.devicePixelRatio, sharpestPixelRatio);
    for (const each of canvases) {
      each.width = Math.round(each.clientWidth * pixelRatio);
      each.height = Math.round(each.clientHeight * pixelRatio);
    }

    scene = describeScene(artwork.clientWidth, artwork.clientHeight);
    const visible: Area = {
      left: canvas.offsetLeft,
      top: canvas.offsetTop,
      right: canvas.offsetLeft + canvas.clientWidth,
      bottom: canvas.offsetTop + canvas.clientHeight,
    };
    for (const layer of layers) {
      layer.area = layer.depth === "far" ? findOverlap(visible, scene.farRainArea) : visible;
      const isEmpty = layer.area.right <= layer.area.left || layer.area.bottom <= layer.area.top;
      const count = isEmpty ? 0 : countDrops(layer.depth, canvas.clientWidth * canvas.clientHeight);
      layer.drops.length = Math.min(layer.drops.length, count);
      for (const drop of layer.drops) if (!isNear(drop, layer.area)) scatterDrop(drop, layer.area);
      while (layer.drops.length < count) layer.drops.push(createDrop(layer.depth, layer.area));
    }
    draw();
  }

  function readWindAngle(): number {
    const gusts = Math.sin(secondsOfRain * 0.35) * 1.1 + Math.sin(secondsOfRain * 0.13 + 1) * 0.7;
    return ((windDegrees + gusts) * Math.PI) / 180;
  }

  function draw(): void {
    for (const each of new Set([context!, nearContext!])) {
      each.setTransform(1, 0, 0, 1, 0, 0);
      each.clearRect(0, 0, each.canvas.width, each.canvas.height);
    }
    const windAngle = readWindAngle();
    const cosine = Math.cos(windAngle) * pixelRatio;
    const sine = Math.sin(windAngle) * pixelRatio;
    for (const { depth, context: layerContext, picture, drops } of layers) {
      for (const { x, y, width, length, opacity } of drops) {
        const showing = depth === "far" ? scene.showFarRain(x, y) : 1;
        const flickeringLight = scene.measureFlickeringLight?.(x, y) ?? 0;
        const light = measureLight(scene.lights, x, y) + flickeringLight * lampBrightness;
        const alpha = Math.min(opacity * light * showing, 1);
        if (alpha < 0.01) continue;
        layerContext.globalAlpha = alpha;
        // Leans each drop along the way it is falling.
        layerContext.setTransform(
          cosine,
          sine,
          -sine,
          cosine,
          (x - canvas.offsetLeft) * pixelRatio,
          (y - canvas.offsetTop) * pixelRatio,
        );
        layerContext.drawImage(picture, -width / 2, -length / 2, width, length);
      }
    }
  }

  function showNextFrame(time: number): void {
    const seconds = Math.min((time - (lastFrameTime ?? time)) / 1000, longestStepSeconds);
    lastFrameTime = time;
    secondsOfRain += seconds;
    lampBrightness = scenery?.move(seconds * 1000) ?? 1;
    const windSlope = Math.tan(readWindAngle());
    for (const { depth, area, drops } of layers) {
      for (const drop of drops) moveDrop(drop, depth, area, seconds, windSlope);
    }
    draw();
    frameRequest = requestAnimationFrame(showNextFrame);
  }

  // Nobody sees the rain on a hidden page, and some players would rather it stood still.
  function fallOrStop(): void {
    cancelAnimationFrame(frameRequest);
    lastFrameTime = undefined;
    if (prefersNoMotion.matches) {
      scenery?.rest();
      lampBrightness = 1;
      draw();
    } else if (!document.hidden) {
      frameRequest = requestAnimationFrame(showNextFrame);
    }
  }

  // Reports the size once at the start as well.
  const sizeObserver = new ResizeObserver(fitToScreen);
  sizeObserver.observe(canvas);
  document.addEventListener("visibilitychange", fallOrStop);
  prefersNoMotion.addEventListener("change", fallOrStop);
  fallOrStop();

  return () => {
    cancelAnimationFrame(frameRequest);
    sizeObserver.disconnect();
    document.removeEventListener("visibilitychange", fallOrStop);
    prefersNoMotion.removeEventListener("change", fallOrStop);
  };
}

function findOverlap(one: Area, other: Area): Area {
  return {
    left: Math.max(one.left, other.left),
    top: Math.max(one.top, other.top),
    right: Math.min(one.right, other.right),
    bottom: Math.min(one.bottom, other.bottom),
  };
}
