import { useId } from "react";
import type { Point } from "@/fight-simulation/arena";
import type { VenueName } from "./fight-venues";
import { readPixel, venueSize } from "./painted-pixels";
import { interpolate } from "./place-on-painted-floor";
import { VenueLayer } from "./venue-room";
import { venuePictures } from "./venue-pictures";

// The top of the near side of the fence, from left to right.
const rails: Record<VenueName, Point[]> = {
  "bookies-cellar": [
    readPixel(100, 432),
    readPixel(342, 700),
    readPixel(1330, 700),
    readPixel(1560, 432),
  ],
  "under-the-alley": [
    readPixel(42, 489),
    readPixel(295, 709),
    readPixel(1377, 709),
    readPixel(1627, 489),
  ],
};

export type FaceInVenue = Point & { scale: number };

// Around a face in the middle of the floor.
const openingRadius = 15.5;
const wireLeftOverFace = 0.15;

// The side of the fence that is between the fighters and whoever is watching. It fades where it
// would cross a face.
export function NearFence({ venue, faces }: { venue: VenueName; faces: FaceInVenue[] }) {
  // Two scenes can be on one page, each with its own faces.
  const id = useId();
  const maskId = `${id}-faces`;
  const softEdgeId = `${id}-soft-edge`;
  const source = venuePictures[venue].nearFence.attributes.src;
  const hiddenFaces = faces.filter((face) => isBehindFence(venue, face));
  if (hiddenFaces.length === 0) return <VenueLayer source={source} />;

  const wholePicture = { y: -venueSize.height, ...venueSize };
  return (
    <>
      <radialGradient id={softEdgeId}>
        <stop offset="0" stopOpacity={1 - wireLeftOverFace} />
        <stop offset="0.45" stopOpacity={1 - wireLeftOverFace} />
        <stop offset="1" stopOpacity="0" />
      </radialGradient>
      <mask id={maskId} maskUnits="userSpaceOnUse" x={0} {...wholePicture}>
        <rect {...wholePicture} fill="white" />
        {hiddenFaces.map(({ x, y, scale }, index) => (
          <circle
            key={index}
            cx={x}
            cy={-y}
            r={openingRadius * scale}
            fill={`url(#${softEdgeId})`}
          />
        ))}
      </mask>
      <g mask={`url(#${maskId})`}>
        <VenueLayer source={source} />
      </g>
    </>
  );
}

function isBehindFence(venue: VenueName, { x, y, scale }: FaceInVenue): boolean {
  const railHeight = interpolate(
    rails[venue].map((point) => ({ from: point.x, to: point.y })),
    x,
  );
  return y - openingRadius * scale < railHeight;
}
