import type { ReactNode } from "react";
import type { Point } from "@/fight-simulation/arena";

// How large the pictures of the venues are, in their own pixels.
export const paintedSize = { width: 1672, height: 941 };

// How large a venue's picture is drawn, in the units of the arena. This makes its floor about as wide
// as the arena, so that fighters fit the room.
export const venueSize = { width: 860, height: 484 };

// Turns a pixel of the picture, counted from its top, into arena units, counted from its bottom.
export function readPixel(pixelX: number, pixelY: number): Point {
  return {
    x: (pixelX / paintedSize.width) * venueSize.width,
    y: (1 - pixelY / paintedSize.height) * venueSize.height,
  };
}

// Whatever is in here is placed in pixels of the picture, counted from its top left corner.
export function PaintedPixels({ children }: { children: ReactNode }) {
  const scaleX = venueSize.width / paintedSize.width;
  const scaleY = venueSize.height / paintedSize.height;
  return (
    <g transform={`translate(0 ${-venueSize.height}) scale(${scaleX} ${scaleY})`}>{children}</g>
  );
}
