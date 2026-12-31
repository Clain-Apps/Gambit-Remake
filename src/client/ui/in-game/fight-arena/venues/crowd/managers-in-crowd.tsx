import { useId } from "react";
import { portraitPictures } from "@/client/ui/in-game/portraits/portrait-pictures";
import type { ManagerIdentity } from "@/shared-types/game/win-conditions";
import type { VenueName } from "../fight-venues";
import { PaintedPixels } from "../painted-pixels";
import { interpolate } from "../place-on-painted-floor";

// The top of the far side of the fence, in pixels of the picture, from left to right.
const farRails: Record<VenueName, { from: number; to: number }[]> = {
  "bookies-cellar": [
    { from: 310, to: 312 },
    { from: 575, to: 270 },
    { from: 1065, to: 270 },
    { from: 1370, to: 315 },
  ],
  "under-the-alley": [
    { from: 232, to: 320 },
    { from: 556, to: 268 },
    { from: 1100, to: 268 },
    { from: 1435, to: 322 },
  ],
};

// Where each stands along the fence, filled in this order. The middle is left to the lamp.
const places = [710, 960, 610, 1060, 510, 1160, 410, 1260];

const size = 64;

// The managers, watching from the front of the crowd behind the far side of the fence.
export function ManagersInCrowd({
  venue,
  managers,
}: {
  venue: VenueName;
  managers: ManagerIdentity[];
}) {
  // Two scenes can be on one page.
  const id = useId();
  const fadeId = `${id}-fade`;
  const maskId = `${id}-edge`;

  return (
    <PaintedPixels>
      {/* Fades the square edges of each portrait into the dark of the crowd. */}
      <radialGradient id={fadeId}>
        <stop offset="0.6" stopColor="white" />
        <stop offset="1" stopColor="white" stopOpacity="0" />
      </radialGradient>
      <mask id={maskId} maskContentUnits="objectBoundingBox">
        <rect width="1" height="1" fill={`url(#${fadeId})`} />
      </mask>
      {managers.slice(0, places.length).map((manager, index) => {
        const picture = manager.portrait && portraitPictures[manager.portrait];
        if (!picture) return null;
        const x = places[index];
        return (
          <image
            key={manager.id}
            href={picture.attributes.src}
            x={x - size / 2}
            y={interpolate(farRails[venue], x) - size * 0.9}
            width={size}
            height={size}
            mask={`url(#${maskId})`}
            // Dimmed to the light the crowd stands in.
            style={{ filter: "brightness(0.8)" }}
          />
        );
      })}
    </PaintedPixels>
  );
}
