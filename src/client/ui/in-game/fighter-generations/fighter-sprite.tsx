import type { ReactNode } from "react";
import type { GameImage } from "@/client/asset-preloading/game-image";

// One still of a fighter, of whichever generation. Everything is in standing heights, facing right,
// with the feet at the origin and y growing downwards.
export type FighterSprite = {
  // For inside an <svg>.
  picture: ReactNode;
  // The same, on a canvas.
  paint(
    context: CanvasRenderingContext2D,
    findPicture: (image: GameImage) => HTMLImageElement | undefined,
  ): void;
  images: GameImage[];
  box: { left: number; top: number; width: number; height: number };
  // Near enough to keep something out of the face's way. Up is above zero.
  face: { across: number; up: number };
  // What to say about the art that is missing, or null when everything is right.
  missingArt: string | null;
  // Keeps the squares sharp when it is drawn larger.
  isPixelArt?: boolean;
};

export type SpritePiece = {
  image: GameImage;
  x: number;
  y: number;
  width: number;
  height: number;
  opacity?: number;
};

// A sprite that is made of pictures laid over each other, from the back to the front.
export function createPictureSprite(
  pieces: SpritePiece[],
  rest: Pick<FighterSprite, "box" | "face" | "missingArt" | "isPixelArt">,
): FighterSprite {
  return {
    ...rest,
    images: pieces.map(({ image }) => image),
    picture: pieces.map(({ image, opacity = 1, ...place }) => (
      <image
        key={image.attributes.src}
        href={image.attributes.src}
        {...place}
        preserveAspectRatio="none"
        style={rest.isPixelArt ? { imageRendering: "pixelated" } : undefined}
        opacity={opacity === 1 ? undefined : opacity.toFixed(2)}
      />
    )),
    paint(context, findPicture) {
      const wasSmoothing = context.imageSmoothingEnabled;
      if (rest.isPixelArt) context.imageSmoothingEnabled = false;
      for (const { image, x, y, width, height, opacity = 1 } of pieces) {
        const picture = findPicture(image);
        if (picture === undefined) continue;
        context.globalAlpha = opacity;
        context.drawImage(picture, x, y, width, height);
      }
      context.globalAlpha = 1;
      context.imageSmoothingEnabled = wasSmoothing;
    },
  };
}

export function describeMissingArt(missingArt: string | undefined): string | null {
  return missingArt === undefined ? null : `No art yet: ${missingArt}`;
}
