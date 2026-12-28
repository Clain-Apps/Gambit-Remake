import { useEffect, useRef, useState } from "react";
import { decodeImage, type GameImage } from "@/client/asset-preloading/game-image";
import { readMillisecondsSince } from "@/client/server-communications/server-clock";
import { findShotIndex, type Caption, type Cinematic, type Stage } from "./cinematic";
import styles from "./cinematic-screen.module.scss";
import { playCinematicSound } from "./cinematic-sounds";
import { drawVignette } from "./draw-scenery";

const shorterSide = 720;
const flashSeconds = 0.145;
const flashStrength = 0.4;
const reducedFlashStrength = 0.04;

// Plays one cinematic from wherever everybody else already is in it. Nobody can pause or skip it by
// themselves, because the server moves everybody on together. To play another, give it another key.
export function CinematicScreen({
  cinematic,
  millisecondsSinceStart,
  startedAtServerTime,
  isPaused = false,
}: {
  cinematic: Cinematic;
  millisecondsSinceStart: number;
  // Left out in the cinematic lab, which plays by itself.
  startedAtServerTime?: number;
  isPaused?: boolean;
}) {
  const canvasReference = useRef<HTMLCanvasElement>(null);
  // A later message about the same cinematic must not make it jump, unless it was paused or goes on.
  const [{ shots, flashes, pictures, soundAddress, description }] = useState(cinematic);
  const [playback, setPlayback] = useState({ firstMilliseconds: millisecondsSinceStart, isPaused });
  if (playback.isPaused !== isPaused) {
    setPlayback({ firstMilliseconds: millisecondsSinceStart, isPaused });
  }
  const { firstMilliseconds } = playback;
  const [shotIndex, setShotIndex] = useState(() => findShotIndex(shots, firstMilliseconds / 1000));

  useEffect(() => {
    const canvas = canvasReference.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const millisecondsIn =
      startedAtServerTime === undefined || isPaused
        ? null
        : readMillisecondsSince(startedAtServerTime);
    const startedAt = performance.now() - (millisecondsIn ?? firstMilliseconds);
    const prefersStillness = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const decodedPictures = new Map<GameImage, HTMLImageElement>();
    for (const image of pictures) {
      decodeImage(image).then(
        (picture) => decodedPictures.set(image, picture),
        () => undefined,
      );
    }
    const stopSound = isPaused ? undefined : playCinematicSound(soundAddress, startedAt);

    function showNextFrame(): void {
      if (!canvas || !context) return;
      const seconds = (isPaused ? firstMilliseconds : performance.now() - startedAt) / 1000;
      const index = findShotIndex(shots, seconds);
      setShotIndex(index);
      fitToScreen(canvas);
      const stage: Stage = {
        context,
        width: canvas.width,
        height: canvas.height,
        findPicture: (image) => decodedPictures.get(image),
      };
      context.fillStyle = "#030507";
      context.fillRect(0, 0, stage.width, stage.height);
      shots[index].draw(stage, prefersStillness ? 0 : seconds - shots[index].startsAt);
      drawVignette(stage);
      drawFlashes(stage, seconds, prefersStillness ? reducedFlashStrength : flashStrength);
      frame = requestAnimationFrame(showNextFrame);
    }

    function drawFlashes({ context, width, height }: Stage, seconds: number, strength: number) {
      for (const { at, colour } of flashes) {
        const age = (seconds - at) / flashSeconds;
        if (age < 0 || age >= 1) continue;
        context.save();
        context.globalAlpha = strength * (1 - age);
        context.fillStyle = colour;
        context.fillRect(0, 0, width, height);
        context.restore();
      }
    }

    let frame = requestAnimationFrame(showNextFrame);
    return () => {
      cancelAnimationFrame(frame);
      stopSound?.();
    };
  }, [shots, flashes, pictures, soundAddress, firstMilliseconds, startedAtServerTime, isPaused]);

  return (
    <section className={styles.cinematic} aria-label={description}>
      <canvas ref={canvasReference} className={styles.picture} width={shorterSide} height={1200} />
      <div className={styles.words} aria-live="polite">
        <CaptionWords key={shotIndex} caption={shots[shotIndex].caption} />
      </div>
    </section>
  );
}

// Always as many pixels along the shorter side, in the screen's own shape.
function fitToScreen(canvas: HTMLCanvasElement): void {
  const { clientWidth, clientHeight } = canvas;
  if (clientWidth === 0 || clientHeight === 0) return;
  const scale = shorterSide / Math.min(clientWidth, clientHeight);
  const width = Math.round(clientWidth * scale);
  const height = Math.round(clientHeight * scale);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
}

function CaptionWords({ caption }: { caption: Caption | undefined }) {
  if (caption === undefined) return null;
  switch (caption.kind) {
    case "speech":
      return <p className={styles.speech}>{caption.text}</p>;
    case "name":
      return (
        <p className={styles.name}>
          {caption.text}
          {caption.detail !== undefined && <span>{caption.detail}</span>}
        </p>
      );
    case "title":
      return (
        <div className={styles.title}>
          <p>{caption.name}</p>
          <h2>{caption.title}</h2>
          <p>{caption.detail}</p>
        </div>
      );
  }
}
