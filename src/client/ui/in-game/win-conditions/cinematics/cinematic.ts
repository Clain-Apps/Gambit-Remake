import type { GameImage } from "@/client/asset-preloading/game-image";

// What a shot is drawn on. Every length is in the canvas's own pixels, and its shape is the
// screen's: upright on a phone, and wide on a game display.
export type Stage = {
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  // Undefined for a picture that could not be downloaded, which is then left out.
  findPicture(image: GameImage): HTMLImageElement | undefined;
};

export type Caption =
  | { kind: "name"; text: string; detail?: string }
  | { kind: "speech"; text: string }
  | { kind: "title"; name: string; title: string; detail: string };

export type Shot = {
  // Seconds into the cinematic. It lasts until the next one starts.
  startsAt: number;
  caption?: Caption;
  // The seconds are since this shot started.
  draw(stage: Stage, seconds: number): void;
};

export type Flash = { at: number; colour: string };

export type Cinematic = {
  // For somebody who cannot see it.
  description: string;
  seconds: number;
  shots: Shot[];
  flashes: Flash[];
  pictures: GameImage[];
  soundAddress: string;
};

export function findShotIndex(shots: Shot[], seconds: number): number {
  return Math.max(
    0,
    shots.findLastIndex(({ startsAt }) => startsAt <= seconds),
  );
}
