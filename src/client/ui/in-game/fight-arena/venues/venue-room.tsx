import type { VenueName } from "./fight-venues";
import { venueSize } from "./place-on-painted-floor";
import { venuePictures } from "./venue-pictures";

const fadeId = "venue-fade";

// Everything behind the fighters. The camera sees past the top and bottom of the picture when the
// fighters are far apart, so there the room fades into the dark around it.
export function VenueRoom({ venue }: { venue: VenueName }) {
  return (
    <>
      <linearGradient id={fadeId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#060606" />
        <stop offset="0.12" stopColor="#060606" stopOpacity="0" />
        <stop offset="0.93" stopColor="#060606" stopOpacity="0" />
        <stop offset="1" stopColor="#060606" />
      </linearGradient>
      <VenueLayer source={venuePictures[venue].room.attributes.src} />
      <rect
        y={-venueSize.height}
        width={venueSize.width}
        height={venueSize.height}
        fill={`url(#${fadeId})`}
      />
    </>
  );
}

// The side of the fence that is between the fighters and whoever is watching.
export function VenueNearFence({ venue }: { venue: VenueName }) {
  return <VenueLayer source={venuePictures[venue].nearFence.attributes.src} />;
}

function VenueLayer({ source }: { source: string }) {
  // The bottom of the picture is at 0, and the scene grows upwards into negative numbers.
  return (
    <image
      href={source}
      y={-venueSize.height}
      width={venueSize.width}
      height={venueSize.height}
      preserveAspectRatio="none"
    />
  );
}
